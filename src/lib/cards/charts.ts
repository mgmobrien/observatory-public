/** The charts of link pictures. They show the same numbers as the ones on the pages, with fewer words. */
import { bridge, outline, placeLabel, stack, type Band } from '$lib/bands';
import { dateTicks, formatCompact, valueTicks } from '$lib/downloads/axis';
import { toDay } from '$lib/downloads/series';
import type { TilePlace } from '$lib/page-data';
import { COLORS, FAINT, GREEN, INK, MARGIN, NIGHT, ORANGE, SOFT, shorten, text, textWidth, type Box } from './draw';

export type Values = Array<number | null>;
const n = (value: number) => +value.toFixed(1);

let ids = 0;
/** For gradients, which need a name of their own within a picture */
const newId = () => `g${(ids = (ids + 1) % 1e6)}`;

/** Room below a chart for its dates */
const DATES = 50;

export interface DateSpan {
	from: string;
	to: string;
}

/** Dates along the bottom, spread so that none touch */
function dateAxis({ from, to }: DateSpan, plot: Box): string {
	const span = Math.max(1, toDay(to) - toDay(from));
	let edge = -Infinity;
	return dateTicks(from, to)
		.map(({ date, label }) => {
			const width = textWidth(label, 23);
			const x = plot.x + ((toDay(date) - toDay(from)) / span) * plot.width;
			const left = Math.min(1200 - 16 - width, Math.max(16, x - width / 2));
			if (left < edge + 34 || Math.abs(left + width / 2 - x) > width) return '';
			edge = left + width;
			return text(left, plot.y + plot.height + 34, label, {
				size: 23,
				fill: FAINT
			});
		})
		.join('');
}

function grid(max: number, plot: Box, format: (value: number) => string, step = 1): string {
	return scaleLines(
		valueTicks(max, step).map((value) => [value, format(value)]),
		max,
		plot
	);
}

/** Drawn over the chart, so that no line runs through a number */
const scaleLines = (ticks: Array<[at: number, label: string]>, max: number, plot: Box): string =>
	ticks
		.map(([at, label]) => {
			const y = plot.y + plot.height * (1 - at / max);
			return (
				`<path d="M0 ${n(y)}H1200" stroke="#fff" stroke-opacity="0.09"/>` +
				text(20, y - 8, label, { size: 22, fill: SOFT, halo: true })
			);
		})
		.join('');

const baseline = (plot: Box) =>
	`<path d="M0 ${n(plot.y + plot.height)}H1200" stroke="#fff" stroke-opacity="0.28" stroke-width="2"/>`;

/** Unbroken stretches of a line, as points */
function stretches(values: Values, plot: Box, max: number, scale = (value: number) => value) {
	const found: Array<Array<[number, number]>> = [];
	let open: Array<[number, number]> | null = null;
	values.forEach((value, i) => {
		if (value === null) {
			open = null;
			return;
		}
		if (!open) found.push((open = []));
		const share = Math.min(1.04, scale(value) / max);
		open.push([n(plot.x + (i / Math.max(1, values.length - 1)) * plot.width), n(plot.y + plot.height * (1 - share))]);
	});
	return found;
}
const join = (points: Array<[number, number]>) => points.map(([x, y]) => `${x} ${y}`).join('L');

/** A line with its glow */
const stroke = (d: string, color: string, width: number) =>
	`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="${width * 3.4}" stroke-linejoin="round" stroke-linecap="round"/>` +
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;

/** One plugin's downloads as a lit mountain from edge to edge */
export function mountain(
	values: Values,
	dates: DateSpan,
	{ color = GREEN, cut = [] as number[], marks = [] as number[] } = {}
) {
	return (box: Box): string => {
		const plot = { ...box, height: box.height - DATES };
		const counted = values.map((value, i) => (cut.includes(i) ? 0 : (value ?? 0)));
		const max = Math.max(1, ...counted) * 1.06;
		const id = newId();
		const shapes = stretches(values, plot, max).map((points) => {
			const line = join(points);
			const floor = plot.y + plot.height;
			return (
				`<path d="M${line}L${points[points.length - 1][0]} ${floor}L${points[0][0]} ${floor}Z" fill="url(#${id})"/>` +
				stroke(`M${line}`, color, 5)
			);
		});
		const ticks = marks
			.map((at) => {
				const x = plot.x + at * plot.width;
				return `<rect x="${n(x - 2)}" y="${n(plot.y + plot.height - 9)}" width="4" height="18" rx="2" fill="${ORANGE}"/>`;
			})
			.join('');
		return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.55"/><stop offset="1" stop-color="${color}" stop-opacity="0.06"/></linearGradient></defs>${shapes.join('')}${grid(max, plot, formatCompact)}${baseline(plot)}${ticks}${dateAxis(dates, plot)}`;
	};
}

export interface NamedLine {
	name: string;
	color: string;
	values: Values;
	/** Points with a one-day jump, which would flatten every other line */
	cut?: number[];
	/** Drawn on top, and thicker */
	main?: boolean;
	/** After the name, such as "12×" */
	note?: string;
}

/** Several lines, each named at its end */
export function lines(
	all: NamedLine[],
	dates: DateSpan,
	{
		format = formatCompact,
		step = 1,
		/** For ranks and other scales where a value isn't its own height */
		scale = (value: number) => value,
		max: top = undefined as number | undefined,
		ticks = undefined as Array<[at: number, label: string]> | undefined
	} = {}
) {
	return (box: Box): string => {
		const shown = all.filter(({ values }) => values.some((value) => value !== null));
		// A long name is cut before its note is
		const label = ({ name, note }: NamedLine) =>
			note
				? `${shorten(name, 280 - textWidth(note, 26, 'Bold'), 26, 'Bold')}  ${note}`
				: shorten(name, 290, 26, 'Bold');
		const names = Math.max(0, ...shown.map((line) => textWidth(label(line), 26, 'Bold')));
		const plot = {
			x: 0,
			y: box.y,
			width: 1200 - names - 58,
			height: box.height - DATES
		};
		const highest = Math.max(
			step,
			...shown.flatMap(({ values, cut = [] }) =>
				values.map((value, i) => (value === null || cut.includes(i) ? 0 : scale(value)))
			)
		);
		const max = top ?? highest * 1.06;

		const order = [...shown].sort((a, b) => Number(!!a.main) - Number(!!b.main));
		const drawn = order
			.map(({ values, color, main }) =>
				stretches(values, plot, max, scale)
					.map((points) => stroke(`M${join(points)}`, color, main ? 7 : 4.5))
					.join('')
			)
			.join('');

		// Names stand at the height where their lines end, pushed apart where they would touch
		const gap = Math.min(34, plot.height / Math.max(1, shown.length));
		const ends = shown
			.map((line) => {
				const last = line.values.findLast((value) => value !== null)!;
				const at = line.values.lastIndexOf(last) / Math.max(1, line.values.length - 1);
				return {
					line,
					at: plot.x + at * plot.width,
					end: plot.y + plot.height * (1 - Math.min(1, scale(last) / max)),
					y: 0
				};
			})
			.sort((a, b) => a.end - b.end);
		ends.forEach((end, i) => (end.y = Math.max(end.end, i ? ends[i - 1].y + gap : plot.y + 8)));
		for (let i = ends.length - 1; i >= 0; i--) {
			ends[i].y = Math.min(ends[i].y, i === ends.length - 1 ? plot.y + plot.height - 6 : ends[i + 1].y - gap);
		}
		const words = ends
			.map(({ line, at: x, end, y }) => {
				const at = plot.x + plot.width;
				return (
					// A line that ends early is led on to its name
					(x < at - 1
						? `<path d="M${n(x)} ${n(end)}H${n(at)}" stroke="${line.color}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>`
						: '') +
					`<circle cx="${n(x)}" cy="${n(end)}" r="${line.main ? 9 : 7}" fill="${line.color}" stroke="${NIGHT}" stroke-width="3"/>` +
					(Math.abs(y - end) > 6
						? `<path d="M${n(at + 9)} ${n(end)}L${n(at + 24)} ${n(y)}" stroke="${line.color}" stroke-opacity="0.6" stroke-width="2" fill="none"/>`
						: '') +
					text(at + 30, y + 9, label(line), {
						size: 26,
						weight: 'Bold',
						fill: line.color,
						halo: true
					})
				);
			})
			.join('');
		const scales = ticks ? scaleLines(ticks, max, plot) : grid(max, plot, format, step);
		return `${baseline(plot)}${drawn}${drawn ? scales : ''}${words}${dateAxis(dates, plot)}`;
	};
}

/** Bars from edge to edge, some of them in orange */
export function bars(
	values: Values,
	{
		dates,
		labels,
		color = COLORS[0],
		highlight = [] as number[],
		highlightColor = ORANGE
	}: {
		dates?: DateSpan;
		/** Under single bars, in place of dates */
		labels?: Array<[index: number, label: string]>;
		color?: string;
		highlight?: number[];
		highlightColor?: string;
	}
) {
	return (box: Box): string => {
		const plot = {
			x: MARGIN,
			y: box.y,
			width: 1200 - 2 * MARGIN,
			height: box.height - DATES
		};
		const max = Math.max(1, ...values.map((value) => value ?? 0)) * 1.04;
		const slot = plot.width / values.length;
		const drawn = values
			.map((value, i) => {
				if (!value) return '';
				const height = Math.max(3, (value / max) * plot.height);
				const lit = highlight.includes(i);
				return `<rect x="${n(plot.x + i * slot + slot * 0.1)}" y="${n(plot.y + plot.height - height)}" width="${n(slot * 0.8)}" height="${n(height)}" rx="${n(Math.min(6, slot * 0.18))}" fill="${lit ? highlightColor : color}"/>`;
			})
			.join('');
		const words = (labels ?? [])
			.map(([i, label]) =>
				text(plot.x + (i + 0.5) * slot, plot.y + plot.height + 34, label, {
					size: 23,
					fill: FAINT,
					anchor: 'middle'
				})
			)
			.join('');
		return `${grid(max, plot, formatCompact)}${drawn}${baseline(plot)}${dates ? dateAxis(dates, plot) : words}`;
	};
}

export interface CardTile {
	name: string;
	note: string;
	/** null is gray */
	change: number | null;
	value: number;
}

const STEPS: Array<[from: number, up: string, down: string]> = [
	[0, '#0b3b30', '#4a2412'],
	[0.05, '#0a5742', '#7a3110'],
	[0.15, '#07805d', '#b4440f'],
	[0.3, '#0aa678', '#e2590f']
];
const toneOf = (change: number | null, reach: number) => {
	if (change === null || Math.round(change * 100) === 0) return '#3f4354';
	const [, up, down] = STEPS.findLast(([from]) => Math.abs(change) / reach >= from)!;
	return change > 0 ? up : down;
};

/** Tiles sized by a number, cut so that they stay close to squares */
export function layTiles(values: number[], box: Box): Box[] {
	const total = values.reduce((sum, value) => sum + value, 0) || 1;
	const unit = (box.width * box.height) / total;
	const placed: Box[] = [];
	let { x, y, width, height } = box;
	for (let start = 0; start < values.length; ) {
		const side = Math.min(width, height);
		const area = (end: number) => values.slice(start, end).reduce((sum, value) => sum + value * unit, 0);
		const worst = (end: number) => {
			const depth = area(end) / side;
			return Math.max(
				...values.slice(start, end).map((value) => Math.max((value * unit) / depth ** 2, depth ** 2 / (value * unit)))
			);
		};
		let end = start + 1;
		while (end < values.length && worst(end + 1) <= worst(end)) end++;
		const depth = area(end) / side;
		let offset = 0;
		for (const value of values.slice(start, end)) {
			const length = (value * unit) / depth;
			placed.push(
				width >= height
					? { x, y: y + offset, width: depth, height: length }
					: { x: x + offset, y, width: length, height: depth }
			);
			offset += length;
		}
		if (width >= height) [x, width] = [x + depth, width - depth];
		else [y, height] = [y + depth, height - depth];
		start = end;
	}
	return placed;
}

function tile({ name, note, change }: CardTile, { x, y, width, height }: Box, reach: number, tone?: string): string {
	const fill = tone ?? toneOf(change, reach);
	const shape = `<rect x="${n(x + 2)}" y="${n(y + 2)}" width="${n(width - 4)}" height="${n(height - 4)}" rx="7" fill="${fill}"/>`;
	const pad = Math.min(14, width * 0.08);
	const room = width - 2 * pad - 2;
	for (const size of [54, 46, 38, 32, 27, 23, 20, 18, 16]) {
		const words = name.split(' ');
		const lines: string[] = [];
		for (const word of words) {
			const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
			if (lines.length && textWidth(joined, size, 'Bold') <= room) lines[lines.length - 1] = joined;
			else lines.push(word);
		}
		const small = Math.max(Math.min(20, size), size * 0.66);
		const high = lines.length * size * 1.08 + small * 1.25 + 20;
		if (high > height || lines.some((line) => textWidth(line, size, 'Bold') > room) || textWidth(note, small) > room)
			continue;
		return (
			shape +
			lines
				.map((line, i) =>
					text(x + pad, y + 10 + size * (0.92 + i * 1.08), line, {
						size,
						weight: 'Bold',
						spacing: -size * 0.02
					})
				)
				.join('') +
			text(x + pad, y + 10 + lines.length * size * 1.08 + small * 0.95, note, {
				size: small,
				fill: INK,
				opacity: 0.88
			})
		);
	}
	// The name alone, cut where enough of it stays to know it by
	const [size, fits] = [20, shorten(name, room, 20, 'Bold')];
	return (fits === name || fits.length > 9) && height > 38
		? shape + text(x + pad, y + 12 + size * 0.9, fits, { size, weight: 'Bold' })
		: shape;
}

/** A treemap from edge to edge, colored by change. Largest first. */
export function treemap(
	tiles: CardTile[],
	{ reach = 1, sides = false, tones = undefined as string[] | undefined } = {}
) {
	return (box: Box): string => {
		const inner = { x: 14, y: box.y, width: 1172, height: box.height - 14 };
		if (!sides) {
			const sorted = [...tiles].sort((a, b) => b.value - a.value);
			const places = layTiles(
				sorted.map(({ value }) => value),
				inner
			);
			return sorted.map((one, i) => tile(one, places[i], reach, tones?.[tiles.indexOf(one) % tones.length])).join('');
		}
		// Gains at the left and losses at the right
		const groups = [tiles.filter(({ change }) => (change ?? 0) > 0), tiles.filter(({ change }) => (change ?? 0) < 0)];
		const [gains, losses] = groups.map((group) => group.reduce((sum, { value }) => sum + value, 0));
		const share = !losses ? 1 : !gains ? 0 : Math.min(0.75, Math.max(0.25, gains / (gains + losses)));
		const split = inner.width * share;
		return groups
			.map((group, i) => {
				if (!group.length) return '';
				const sorted = [...group].sort((a, b) => b.value - a.value);
				const part = i ? { ...inner, x: inner.x + split, width: inner.width - split } : { ...inner, width: split };
				const places = layTiles(
					sorted.map(({ value }) => value),
					part
				);
				return sorted.map((one, j) => tile(one, places[j], reach)).join('');
			})
			.join('');
	};
}

/** Every band's color and name in one row above the chart, as far as they fit */
export function placeKey(bands: Array<{ name: string; color: string }>, box: Box, question = ''): string {
	// Smaller type before shorter names
	const size = [24, 22].find((size) => keyWidth(bands, size, question) < 1200 - 2 * MARGIN) ?? 22;
	const start = MARGIN + (question ? textWidth(question, size) + 24 : 0);
	const most =
		keyWidth(bands, size, question) < 1200 - 2 * MARGIN
			? Infinity
			: (1200 - MARGIN - start) / Math.min(5, bands.length) - 52;
	let x = start;
	return (
		(question ? text(MARGIN, box.y + 21, question, { size, fill: SOFT }) : '') +
		bands
			.map(({ name, color }) => {
				const words = shorten(name, most, size, 'Bold');
				const at = x;
				x += textWidth(words, size, 'Bold') + 58;
				if (x > 1200) return '';
				return `<rect x="${n(at)}" y="${n(box.y + 3)}" width="20" height="20" rx="5" fill="${color}"/>${text(at + 29, box.y + 21, words, { size, weight: 'Bold' })}`;
			})
			.join('')
	);
}
const keyWidth = (bands: Array<{ name: string }>, size: number, question: string) =>
	bands.reduce(
		(sum, { name }) => sum + textWidth(name, size, 'Bold') + 58,
		question ? textWidth(question, size) + 24 : 0
	);

/** Plugins stacked week by week, each in its color, with the name on the band */
export function bandChart(bands: Array<Band & { color: string }>, dates: DateSpan, share: boolean) {
	return (box: Box): string => {
		// The largest at the bottom, as on the page
		const layers = stack(bands, share);
		const keyed = placeKey(bands, box);
		const plot = { ...box, y: box.y + 48, height: box.height - DATES - 48 };
		const last = Math.max(1, (layers[0]?.low.length ?? 2) - 1);
		// Placed point by point, because a scaled drawing would have scaled borders
		const place = (path: string) =>
			path.replace(
				/(-?[\d.]+) (-?[\d.]+)/g,
				(_, x, y) => `${n(plot.x + (x / last) * plot.width)} ${n(plot.y + (y / 100) * plot.height)}`
			);
		const shapes = layers
			.map(
				(layer, i) =>
					`<path d="${place(outline(layer))}" fill="${bands[i].color}" stroke="${NIGHT}" stroke-width="2.5"/>`
			)
			.join('');
		const names = layers
			.map((layer) => {
				const label = placeLabel(layer, {
					width: plot.width / 1.35,
					height: plot.height / 1.35
				});
				if (!label) return '';
				const size = Math.max(22, label.size * 1.35);
				return text(
					plot.x + (label.x / 100) * plot.width,
					plot.y + (label.y / 100) * plot.height + size * 0.35,
					layer.name,
					{
						size,
						weight: 'Bold',
						fill: '#08090f',
						anchor: 'middle'
					}
				);
			})
			.join('');
		return `${keyed}${shapes}${names}${dateAxis(dates, plot)}`;
	};
}

export interface CardDot {
	name: string;
	/** From 0 to 1, from the left and from the bottom */
	x: number;
	y: number;
	color: string;
	radius?: number;
	/** Named before the others, and ringed */
	main?: boolean;
	/** Never named */
	silent?: boolean;
}

/** Dots with as many names as fit. The first ones get theirs first. */
export function dots(
	all: CardDot[],
	{
		inset = [40, 20, 60, 40] as [left: number, top: number, right: number, bottom: number],
		most = 16,
		under = '' as string | ((plot: Box) => string),
		size = 25,
		glow = false
	} = {}
) {
	return (box: Box): string => {
		const [left, top, right, bottom] = inset;
		const plot = {
			x: left,
			y: box.y + top,
			width: 1200 - left - right,
			height: box.height - top - bottom
		};
		const at = all.map((dot) => ({
			...dot,
			cx: plot.x + dot.x * plot.width,
			cy: plot.y + (1 - dot.y) * plot.height,
			r: dot.radius ?? 7
		}));
		const taken: Array<[number, number, number, number]> = at
			.filter(({ r, main }) => r >= 5 || main)
			.map(({ cx, cy, r }) => [cx - r, cy - r, cx + r, cy + r]);
		const marks = at
			.map(
				({ cx, cy, r, color, main }) =>
					(glow && r > 2.4
						? `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 2.6)}" fill="${color}" opacity="0.18"/>`
						: '') +
					`<circle cx="${n(cx)}" cy="${n(cy)}" r="${main ? r + 5 : r}" fill="${color}"${r >= 5 ? ` stroke="${main ? INK : NIGHT}" stroke-width="${main ? 4 : 2}"` : ''}/>`
			)
			.join('');
		let count = 0;
		const names = [...at]
			.sort((a, b) => Number(!!b.main) - Number(!!a.main))
			.map(({ name, cx, cy, r, main, silent }) => {
				if (silent || count >= most) return '';
				const big = main ? size + 6 : size;
				const words = shorten(name, 330, big, 'Bold');
				const width = textWidth(words, big, 'Bold');
				const reach = r + 9 + (main ? 5 : 0);
				const spots: Array<[number, number]> = [
					[cx + reach, cy + big * 0.35],
					[cx - reach - width, cy + big * 0.35],
					[cx - width / 2, cy - reach],
					[cx - width / 2, cy + reach + big * 0.75]
				];
				const spot = spots.find(([x, y]) => {
					const area = [x - 5, y - big * 0.85, x + width + 5, y + big * 0.28];
					return (
						area[0] > 12 &&
						area[2] < 1188 &&
						area[1] > box.y - 6 &&
						area[3] < 624 &&
						!taken.some(
							([a, b, c, d]) =>
								a < area[2] && c > area[0] && b < area[3] && d > area[1] && !(a === cx - r && b === cy - r)
						)
					);
				});
				if (!spot) return '';
				count++;
				taken.push([spot[0] - 5, spot[1] - big * 0.85, spot[0] + width + 5, spot[1] + big * 0.28]);
				return text(spot[0], spot[1], words, {
					size: big,
					weight: 'Bold',
					halo: true
				});
			})
			.join('');
		return `${typeof under === 'string' ? under : under(plot)}${marks}${names}`;
	};
}

/** A row per plugin: its name, its weeks as a small mountain, and its number */
export function rows(all: Array<{ name: string; values: Values; note: string; color?: string }>) {
	return (box: Box): string => {
		const height = Math.min(120, (box.height - 24) / all.length);
		return all
			.map(({ name, values, note, color = COLORS[0] }, i) => {
				const y = box.y + i * height;
				const plot = { x: 420, y: y + 10, width: 530, height: height - 18 };
				const max = Math.max(1, ...values.map((value) => value ?? 0));
				const shapes = stretches(values, plot, max)
					.map(
						(points) =>
							`<path d="M${join(points)}L${points[points.length - 1][0]} ${plot.y + plot.height}L${points[0][0]} ${plot.y + plot.height}Z" fill="${color}" fill-opacity="0.85"/>`
					)
					.join('');
				const middle = y + height / 2 + 10;
				return (
					`<path d="M${MARGIN} ${n(y)}H1144" stroke="#fff" stroke-opacity="0.1"/>${shapes}` +
					text(MARGIN, middle, shorten(name, 340, 29, 'Bold'), {
						size: 29,
						weight: 'Bold'
					}) +
					text(1200 - MARGIN, middle, note, {
						size: 29,
						weight: 'Bold',
						fill: SOFT,
						anchor: 'end'
					})
				);
			})
			.join('');
	};
}

export { bridge };
