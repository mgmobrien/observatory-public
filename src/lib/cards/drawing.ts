/**
 * How the picture that is being drawn right now should look, and what someone asked to see in it.
 *
 * A picture is drawn in one go, without waiting for anything, so the charts can read this from one
 * place and don't need it handed down through every function.
 */
export interface Drawing {
	/** The width of the whole picture, in its own units */
	width: number;
	height: number;
	/** Lines with a soft light around them, as on a night sky */
	glow: boolean;
	/** Corners of tiles and bars, as a multiple */
	round: number;
	/** Drawn like the charts on our pages: thin lines, the scale beside the chart and a key above it */
	calm: boolean;
	/** One color for what matters, and gray for everything else */
	focus: boolean;
	/** Free room at the left and the right of a calm chart */
	edge: number;
	/** Ids or names of what stands out. Everything else fades. */
	highlight: string[];
	/** Colors for the lines, bands and bars, in the order in which they are drawn */
	colors: string[];
	/** Filled by the charts, for a page that answers when someone points at it */
	marks: Mark[];
	/** The colors that were used and what they stand for, for people who want to change them */
	tints: Tint[];
	/** Which of `highlight` this chart has */
	found: Set<string>;
}

export interface Tint {
	/** Empty where a chart has one color for everything */
	name: string;
	color: string;
}

/** Values that stand side by side, such as weeks */
export interface TrackMark {
	kind: 'track';
	x: number;
	y: number;
	width: number;
	height: number;
	/** What each column is, such as "Week to Dec 24" */
	heads: string[];
	lines: Array<{
		name: string;
		color: string;
		/** How high the line is at each column, or null where nothing was counted */
		at: Array<number | null>;
		/** The value in words */
		says: Array<string | null>;
	}>;
}

/** Things of their own, such as tiles and dots */
export interface SpotsMark {
	kind: 'spots';
	/** Left, top, width, height, and what it says */
	spots: Array<[x: number, y: number, width: number, height: number, name: string, says: string]>;
}
export type Mark = TrackMark | SpotsMark;

const PLAIN: Drawing = {
	width: 1200,
	height: 630,
	glow: true,
	round: 1,
	calm: false,
	focus: false,
	edge: 0,
	highlight: [],
	colors: [],
	marks: [],
	tints: [],
	found: new Set()
};

export let drawing: Drawing = PLAIN;

/** Draws with these settings. `draw` must not wait for anything. */
export function drawWith<T>(settings: Partial<Drawing>, draw: () => T): T {
	const before = drawing;
	drawing = { ...PLAIN, ...settings };
	try {
		return draw();
	} finally {
		drawing = before;
	}
}

/** The color of one line, band or bar: what someone chose for it, or else the usual one */
export function tint(at: number, usual: string, name = ''): string {
	const color = drawing.colors[at] ?? usual;
	drawing.tints[at] = { name, color };
	return color;
}

const simple = (value: string) =>
	value
		.toLowerCase()
		.replace(/^\d+\. /, '')
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '');

/** Whether something is one of those to stand out. Several plugins can share a name, so an id counts too. */
export const isChosen = (name: string, id?: string): boolean =>
	drawing.highlight.filter((asked) => {
		const is = asked === id || simple(asked) === simple(name);
		if (is) drawing.found.add(asked);
		return is;
	}).length > 0;

type Named = { name: string; id?: string };

/** Fades what is not chosen, but only when something in this chart is */
export function fading(all: Named[]): (one: Named) => boolean {
	const any = all.filter(({ name, id }) => isChosen(name, id)).length > 0;
	return (one) => any && !isChosen(one.name, one.id);
}

export const FADED = 0.18;
