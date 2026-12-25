/**
 * How every chart answers the pointer, a finger and the keyboard.
 *
 * - A mouse reads the nearest value as it moves, and a click follows the chart's link.
 * - The first tap reads a value, and a second tap on the same one follows the link.
 * - With the keyboard, the arrow keys, Home and End move between values, Enter follows the link and
 *   Escape closes the value. What is shown is also read out.
 *
 * `PointChart.svelte` and `ChartFrame.svelte` use `pointing`. Marks that are links of their own,
 * such as the bars of a short list, use `tipFor`.
 */
import { writable } from 'svelte/store';

export interface LineRow {
	id?: string;
	fill: string;
	name: string;
	value: string;
}

export interface TipText {
	/** The number, or what happened */
	value: string;
	/** The date or whatever else places it */
	note?: string;
	/** What a click leads to */
	hint?: string;
	/** For a finger: makes the whole tip a link, where the marks are too small to tap twice */
	href?: string;
	/** One line per series, with the class of its color */
	rows?: LineRow[];
	/** The id or name of the row whose line is pointed at */
	pointed?: string | null;
}

/** Below when the words above a chart matter more, and beside the value on a tall chart */
export type TipPlace = 'above' | 'below' | 'beside';
/** For marks all over a picture: the corner of the mark that a mouse is not heading to */
export interface TipSide {
	right: boolean;
	below: boolean;
}

export interface Tip extends TipText {
	place: TipPlace;
	/** Stands at this corner of the mark instead, as far as there is room */
	side?: TipSide;
	/** In pixels of the page: the middle of the mark, and the top and bottom of the chart */
	x: number;
	top: number;
	bottom: number;
}

/** The one floating tip, drawn by ChartTip.svelte in the layout */
export const tip = writable<Tip | null>(null);
/** What a screen reader says after a key was pressed */
export const spoken = writable('');

export const speak = ({ value, note, rows }: TipText) =>
	spoken.set(
		[value, note, ...(rows ?? []).map((row) => `${row.name}, ${row.value}`)]
			.filter(Boolean)
			.join('. ')
	);

export function placeTip(
	node: Element,
	share: number,
	text: TipText,
	place: TipPlace = 'above',
	side?: TipSide
) {
	const { left, width, top, bottom } = node.getBoundingClientRect();
	tip.set({
		...text,
		// A finger would cover a tip below
		place: place === 'below' && matchMedia('(hover: none)').matches ? 'above' : place,
		side,
		x: left + share * width + window.scrollX,
		top: top + window.scrollY,
		bottom: bottom + window.scrollY
	});
}

/** Where the pointer is in a chart, in pixels from its corner */
export interface Place {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface Pointing {
	/** Where each value stands along the width, from 0 to 1, in rising order */
	at: number[];
	/**
	 * For charts whose values also differ in height: the value at a place, in pixels from the
	 * chart's corner, or null when none is near. `at` then only gives the order for the arrow keys.
	 */
	find?: (x: number, y: number) => number | null;
	/** For charts with several lines: where the pointer is, before each `read`, so that one can be singled out */
	follow?: (place: Place) => void;
	/** The value shown now */
	index: number | null;
	/** null when nothing is read any more, by key when Escape was pressed */
	read: (index: number | null, byKey: boolean) => void;
	/** For charts that are not links: called on a click, a second tap, or Enter */
	choose?: (index: number) => void;
}

/** The middle of each of `count` equal columns */
export const columns = (count: number): number[] =>
	Array.from({ length: count }, (_, i) => (i + 0.5) / count);
/** `count` points from edge to edge */
export const points = (count: number): number[] =>
	Array.from({ length: count }, (_, i) => (count > 1 ? i / (count - 1) : 0.5));

export function nearest(at: number[], share: number): number {
	let low = 0;
	let high = at.length - 1;
	while (low < high) {
		const middle = (low + high) >> 1;
		if ((at[middle] + at[middle + 1]) / 2 < share) low = middle + 1;
		else high = middle;
	}
	return low;
}

/** A line at one position of a chart. `height` runs from 0 at the bottom to 1 at the top. */
export interface LineHeight {
	id: string;
	height: number;
}

/** How far from a line, in pixels, the pointer still means it */
const REACH = 28;

/**
 * The line that the pointer is on or close to. It measures to the drawn line and not only to the
 * value read, because a steep line can be far above or below that one.
 */
export function lineAt(
	{ x, y, width, height }: Place,
	at: number[],
	heights: (index: number) => LineHeight[]
): string | null {
	const index = nearest(at, x / width);
	const spread = Math.max(1, Math.ceil((8 / width) * at.length));
	const from = Math.max(0, index - spread);
	const to = Math.min(at.length - 1, index + spread);
	const place = (i: number, line: LineHeight) => [at[i] * width, (1 - line.height) * height];
	let found: string | null = null;
	let closest = REACH;
	const candidates = heights(index).map(({ id }) => id);
	let before = new Map<string, number[]>();
	for (let i = from; i <= to; i++) {
		const here = new Map(heights(i).map((line) => [line.id, place(i, line)]));
		for (const id of candidates) {
			const end = here.get(id);
			if (!end) continue;
			const [x1, y1] = before.get(id) ?? end;
			const [dx, dy] = [end[0] - x1, end[1] - y1];
			const along = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
			const distance = Math.hypot(x - x1 - along * dx, y - y1 - along * dy);
			if (distance < closest) [found, closest] = [id, distance];
		}
		before = here;
	}
	return found;
}

/** The band that the pointer is in, where `tops` holds the upper edges at that position */
export function bandAt({ y, height }: Place, tops: LineHeight[]): string | null {
	const up = 1 - y / height;
	return [...tops].sort((a, b) => a.height - b.height).find((band) => up <= band.height)?.id ?? null;
}

export function pointing(node: HTMLElement, options: Pointing) {
	let touched = false;
	/** The last tap landed on the value that was already shown */
	let again = false;

	const read = (index: number | null, byKey = false) => {
		if (index !== options.index) options.read(index, byKey);
	};
	const indexAt = (event: PointerEvent) => {
		const { left, top, width, height } = node.getBoundingClientRect();
		options.follow?.({ x: event.clientX - left, y: event.clientY - top, width, height });
		if (options.find) return options.find(event.clientX - left, event.clientY - top);
		return nearest(options.at, (event.clientX - left) / width);
	};

	function move(event: PointerEvent) {
		// Browsers also send a move when the page scrolls under a mouse that stands still
		if (event.pointerType === 'mouse' && !event.movementX && !event.movementY) return;
		read(indexAt(event));
	}
	function down(event: PointerEvent) {
		touched = event.pointerType === 'touch';
		const index = indexAt(event);
		again = index !== null && index === options.index;
		read(index);
		if (touched) document.addEventListener('pointerdown', elsewhere, true);
	}
	/** A finger always leaves, so a tapped value stays until something else is tapped */
	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') read(null);
	}
	function elsewhere({ target }: PointerEvent) {
		// The tip can be a link
		if (node.contains(target as Node) || (target as Element).closest?.('[data-testid=chart-tip]')) return;
		document.removeEventListener('pointerdown', elsewhere, true);
		read(null);
	}
	function click(event: MouseEvent) {
		// `detail` is 0 when Enter was pressed on a link
		if (event.detail && touched && !again) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		if (options.index !== null) options.choose?.(options.index);
	}
	function focus() {
		if (options.index === null && node.matches(':focus-visible')) read(options.at.length - 1, true);
	}
	function blur() {
		read(null);
	}
	function key(event: KeyboardEvent) {
		const last = options.at.length - 1;
		const index = options.index ?? last + 1;
		const next = {
			ArrowLeft: Math.max(0, index - 1),
			ArrowRight: Math.min(last, index + 1),
			Home: 0,
			End: last
		}[event.key];
		if (event.key === 'Escape') read(null, true);
		if (event.key === 'Enter' && options.index !== null) options.choose?.(options.index);
		if (next === undefined) return;
		event.preventDefault();
		read(next, true);
	}

	const listeners = {
		pointermove: move,
		pointerdown: down,
		pointerleave: leave,
		click,
		focus,
		blur,
		keydown: key
	} as unknown as unknown as Record<string, EventListener>;
	for (const [name, listener] of Object.entries(listeners)) node.addEventListener(name, listener);

	return {
		update: (next: Pointing) => (options = next),
		destroy() {
			for (const [name, listener] of Object.entries(listeners))
				node.removeEventListener(name, listener);
			document.removeEventListener('pointerdown', elsewhere, true);
		}
	};
}

interface MarkTip extends TipText {
	/** Where the tip points along the mark's width, from 0 to 1 */
	share?: number;
	place?: TipPlace;
	/** Set for marks that don't show all of this themselves: the first tap reads, the second follows */
	tap?: boolean;
}

/** Shows a tip for one mark */
export function tipFor(node: HTMLElement, text: MarkTip) {
	let shown = false;
	let touched = false;

	function show() {
		shown = true;
		placeTip(node, text.share ?? 0.5, text, text.place);
	}
	function hide() {
		if (shown) tip.set(null);
		shown = false;
		document.removeEventListener('pointerdown', elsewhere, true);
	}
	function elsewhere({ target }: PointerEvent) {
		if (!node.contains(target as Node)) hide();
	}
	/** Also on moves, because a mouse can be here already when the page starts to listen */
	function enter(event: PointerEvent) {
		if (event.pointerType !== 'touch' && !shown) show();
	}
	/** A finger always leaves, so what a tap shows stays until something else is tapped */
	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') hide();
	}
	function down(event: PointerEvent) {
		touched = event.pointerType === 'touch';
	}
	function click(event: MouseEvent) {
		// `detail` is 0 when Enter was pressed
		if (!text.tap || !touched || !event.detail || shown) return;
		event.preventDefault();
		event.stopPropagation();
		show();
		document.addEventListener('pointerdown', elsewhere, true);
	}
	function focus() {
		if (node.matches(':focus-visible')) show();
	}
	const listeners = {
		pointerenter: enter,
		pointermove: enter,
		pointerleave: leave,
		pointerdown: down,
		click,
		focusin: focus,
		focusout: hide
	} as unknown as unknown as Record<string, EventListener>;
	for (const [name, listener] of Object.entries(listeners)) node.addEventListener(name, listener);
	return {
		update(next: MarkTip) {
			text = next;
			// A tile can change what it shows while it is being read
			if (shown) show();
		},
		destroy() {
			for (const [name, listener] of Object.entries(listeners))
				node.removeEventListener(name, listener);
			hide();
		}
	};
}
