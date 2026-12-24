/** The shapes of Bands.svelte: bands of color stacked week by week, with a name on each where it fits. */

export interface Band {
	id: string;
	name: string;
	/** Downloads by week, oldest first. null when a week was not counted, or before the first count. */
	weeks: Array<number | null>;
}

export interface Layer {
	id: string;
	name: string;
	/** Height of the band's lower and upper edge in each week, from 0 to 100 */
	low: number[];
	high: number[];
}

/** Weeks without a count, between two that have one, get a value in between so that the band goes on */
export function bridge(weeks: Array<number | null>): number[] {
	return weeks.map((value, i) => {
		if (value !== null) return value;
		const before = weeks.slice(0, i).findLastIndex((v) => v !== null);
		const next = weeks.slice(i).findIndex((v) => v !== null);
		if (before < 0) return 0;
		if (next < 0) return weeks[before]!;
		const share = (i - before) / (i + next - before);
		return weeks[before]! + share * (weeks[i + next]! - weeks[before]!);
	});
}

/** `share` stretches every week to the full height. Otherwise the busiest week fills it. */
export function stack(bands: Band[], share: boolean): Layer[] {
	const values = bands.map(({ weeks }) => bridge(weeks));
	const count = values[0]?.length ?? 0;
	const totals = Array.from({ length: count }, (_, i) =>
		values.reduce((all, weeks) => all + weeks[i], 0)
	);
	const top = Math.max(1, ...totals);
	const base = new Array(count).fill(0);
	return bands.map(({ id, name }, band) => {
		const low = [...base];
		for (let i = 0; i < count; i++) {
			base[i] += (100 * values[band][i]) / (share ? totals[i] || 1 : top);
		}
		return { id, name, low, high: [...base] };
	});
}

/** An edge that passes through every week's value and bends between them */
function edge(heights: number[], from: number, to: number): string {
	const step = from < to ? 1 : -1;
	let path = '';
	for (let i = from + step; i !== to + step; i += step) {
		const middle = i - step / 2;
		const [before, now] = [heights[i - step], heights[i]].map((h) => (100 - h).toFixed(2));
		path += `C${middle} ${before} ${middle} ${now} ${i} ${now}`;
	}
	return path;
}

/** For a drawing that is as many units wide as there are weeks, less one, and 100 high */
export function outline({ low, high }: Layer): string {
	const last = low.length - 1;
	const y = (height: number) => (100 - height).toFixed(2);
	return `M0 ${y(high[0])}${edge(high, 0, last)}L${last} ${y(low[last])}${edge(low, last, 0)}Z`;
}

export interface Label {
	/** The middle of the name, in percent of the chart */
	x: number;
	y: number;
	/** In pixels */
	size: number;
}

const SIZES = [30, 24, 19, 15, 12.5];
/** Width of an average letter as a share of the font size */
const LETTER = 0.6;

/** The largest size at which the name fits inside its band, and where. null when it fits nowhere. */
export function placeLabel(
	{ name, low, high }: Layer,
	box: { width: number; height: number }
): Label | null {
	const last = low.length - 1;
	for (const size of SIZES) {
		const span = ((name.length * LETTER * size + 16) / box.width) * last;
		const needed = ((size * 1.35 + 4) / box.height) * 100;
		if (span > last) continue;
		let best: { at: number; room: number; middle: number } | null = null;
		for (let at = 0; at + span <= last + 1e-9; at += last / 60) {
			const [from, to] = [Math.floor(at), Math.min(last, Math.ceil(at + span))];
			const floor = Math.max(...low.slice(from, to + 1));
			const room = Math.min(...high.slice(from, to + 1)) - floor;
			if (room >= needed && room > (best?.room ?? 0)) best = { at, room, middle: floor + room / 2 };
		}
		if (best) {
			return {
				x: ((best.at + span / 2) / last) * 100,
				y: 100 - best.middle,
				size
			};
		}
	}
	return null;
}
