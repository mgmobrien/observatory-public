// Divides a rectangle into tiles by size, once for a wide box and once for a phone.
// It runs when the page data is generated, so the browser only draws.
import type { TilePlace, Tiled } from '$lib/page-data';

interface Box {
	width: number;
	height: number;
	/** How many tiles fit without the smallest becoming too small to read or tap */
	count: number;
	minFont: number;
	maxFont: number;
}

interface Item {
	name: string;
	value: number;
	/** Characters in the number below the name */
	noteLength: number;
	/** Shown on phones too, however small it is */
	keep?: boolean;
}

// Sizes are in hundredths of the box's width. Treemap.svelte sets the same proportions.
const SHAPES: Record<'tall' | 'flat' | 'full', { wide: Box; narrow: Box }> = {
	tall: {
		wide: { width: 100, height: 68, count: 30, minFont: 1.6, maxFont: 6 },
		narrow: { width: 100, height: 120, count: 17, minFont: 3.4, maxFont: 9 }
	},
	// Across the whole page, with a name on almost every tile
	full: {
		wide: { width: 100, height: 40, count: 20, minFont: 0.95, maxFont: 2.2 },
		narrow: { width: 100, height: 140, count: 20, minFont: 2.9, maxFont: 5 }
	},
	// Across the whole page
	flat: {
		wide: { width: 100, height: 26, count: 20, minFont: 1.05, maxFont: 2 },
		narrow: { width: 100, height: 95, count: 20, minFont: 3.2, maxFont: 5 }
	}
};

/** Space between a tile's edge and its text, on each side */
const PADDING = 0.45;
/** Widths of an average letter and digit, and height of a line, as shares of the font size */
const LETTER = 0.63;
const DIGIT = 0.68;
const LINE = 1.2;

/** `items` go from largest to smallest */
export function layOutTiles<T extends Item>(
	items: T[],
	shape: keyof typeof SHAPES = 'tall'
): Array<Omit<T, 'keep' | 'noteLength'> & Tiled> {
	const wide = places(items, SHAPES[shape].wide);
	const narrow = places(items, SHAPES[shape].narrow);
	return items.flatMap((item) => {
		const { keep: _, noteLength: __, ...rest } = item;
		const place = wide.get(item);
		return place ? [{ ...rest, wide: place, narrow: narrow.get(item) ?? null }] : [];
	});
}

/** Neither side gets less than this share of the box, so that its tiles stay readable */
const LEAST_SHARE = 0.2;
/** Tiles on each side on phones */
const NARROW_SIDE = 8;

/** Two groups in one box: side by side in the wide one, and one above the other on phones */
export function layOutSides<T extends Item>(
	first: T[],
	second: T[],
	shape: keyof typeof SHAPES = 'tall'
): Array<Omit<T, 'keep' | 'noteLength'> & Tiled> {
	const { wide, narrow } = SHAPES[shape];
	const wideShare = shareOf(first, second);
	const [top, bottom] = [first, second].map((items) => items.slice(0, NARROW_SIDE));
	const narrowShare = shareOf(top, bottom);

	const inWide = new Map([
		...places(first, { ...wide, width: wide.width * wideShare }),
		...moved(places(second, { ...wide, width: wide.width * (1 - wideShare) }), wide.width * wideShare, 0)
	]);
	const inNarrow = new Map([
		...places(top, { ...narrow, height: narrow.height * narrowShare }),
		...moved(
			places(bottom, { ...narrow, height: narrow.height * (1 - narrowShare) }),
			0,
			narrow.height * narrowShare
		)
	]);
	return [...first, ...second].flatMap((item) => {
		const { keep: _, noteLength: __, ...rest } = item;
		const place = inWide.get(item);
		return place ? [{ ...rest, wide: place, narrow: inNarrow.get(item) ?? null }] : [];
	});
}

function shareOf(first: Item[], second: Item[]): number {
	if (!first.length || !second.length) return first.length ? 1 : 0;
	const [a, b] = [first, second].map((items) => items.reduce((sum, { value }) => sum + value, 0));
	return Math.min(1 - LEAST_SHARE, Math.max(LEAST_SHARE, a / (a + b)));
}

const moved = <T>(places: Map<T, TilePlace>, right: number, down: number) =>
	[...places].map(([item, [x, y, ...size]]): [T, TilePlace] => [
		item,
		[round(x + right), round(y + down), ...size]
	]);

function places<T extends Item>(items: T[], box: Box): Map<T, TilePlace> {
	const kept = items.filter(({ keep }) => keep).length;
	let others = box.count - kept;
	const shown = items.filter(({ keep }) => keep || others-- > 0);

	const total = shown.reduce((sum, { value }) => sum + value, 0);
	const unit = (box.width * box.height) / total;
	const result = new Map<T, TilePlace>();
	let [x, y, width, height] = [0, 0, box.width, box.height];

	// Fills the shorter side with a row of tiles, as long as that makes them more square
	for (let start = 0; start < shown.length; ) {
		const side = Math.min(width, height);
		let end = start + 1;
		while (end < shown.length && worst(start, end + 1) <= worst(start, end)) end++;

		const depth = area(start, end) / side;
		let offset = 0;
		for (const item of shown.slice(start, end)) {
			const length = (item.value * unit) / depth;
			const [w, h] = width >= height ? [depth, length] : [length, depth];
			const [left, top] = width >= height ? [x, y + offset] : [x + offset, y];
			result.set(item, [left, top, w, h, fontSize(item, w, h, box)].map(round) as TilePlace);
			offset += length;
		}
		if (width >= height) [x, width] = [x + depth, width - depth];
		else [y, height] = [y + depth, height - depth];
		start = end;

		/** How far the least square tile of a row is from a square */
		function worst(from: number, to: number): number {
			const depth = area(from, to) / side;
			return Math.max(
				...shown.slice(from, to).map(({ value }) => {
					const length = (value * unit) / depth;
					return Math.max(length / depth, depth / length);
				})
			);
		}
	}
	return result;

	function area(from: number, to: number): number {
		return shown.slice(from, to).reduce((sum, { value }) => sum + value * unit, 0);
	}
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * The largest font at which a name and a number below it fit. It is negative when the name has
 * to be cut short, and 0 when only the number fits.
 */
function fontSize({ name, noteLength }: Item, width: number, height: number, box: Box): number {
	const words = name.split(/\s+/);
	const room = { width: width - 4 * PADDING, height: height - 4 * PADDING };
	for (let font = box.maxFont; font >= box.minFont; font *= 0.95) {
		const letters = room.width / (font * LETTER);
		let lines = 1;
		let length = 0;
		for (const word of words) {
			if (length && length + 1 + word.length > letters) {
				lines++;
				length = 0;
			}
			length += (length ? 1 : 0) + word.length;
		}
		const widest = Math.max(...words.map((word) => word.length));
		const noteFits = noteLength * font * DIGIT <= room.width;
		if (noteFits && widest <= letters && (lines + 1) * font * LINE <= room.height) return font;
	}
	const fits = room.width >= box.minFont * DIGIT * noteLength && room.height >= box.minFont * LINE * 2;
	return fits ? -box.minFont : 0;
}
