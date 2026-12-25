/**
 * The picture of every listed plugin at the top of /plugins: from left to right in the order they
 * arrived, and higher with more downloads. The page holds only the heights, two characters each,
 * so that it opens quickly. Names and numbers come from a second file once someone points at it.
 *
 * Imports here are relative because the build script runs outside Vite.
 */

/** What the page needs to draw the picture */
export interface SkyData {
	dataDate: string;
	/** Plugins in the picture */
	count: number;
	/** The height of each plugin by total downloads, packed by `packHeights` */
	heights: string;
	/** Total downloads at the top of the picture */
	top: number;
	/** Position of the first plugin that arrived after Obsidian began automatic reviews */
	reviewed: number;
	/** Position of the first plugin of each year */
	years: Array<{ year: string; at: number }>;
}

/** Read by the browser when someone points at the picture. Every list is in order of arrival. */
export interface SkyPlugins {
	dataDate: string;
	ids: string[];
	names: string[];
	totals: number[];
	/** Downloads this week, or null when unknown */
	weeks: Array<number | null>;
	/** Day each plugin was first counted */
	arrived: string[];
}

/**
 * Read by the browser the first time someone arranges the plugins in another way or points at one.
 * Every list is in order of arrival, except that of the categories.
 */
export interface SkyMore {
	dataDate: string;
	categories: Array<{ id: string; name: string }>;
	/** Position of each plugin's main category in `categories` */
	category: number[];
	/** Hours from the latest version to the end of the data's last day */
	updated: number[];
	/** Stars on GitHub, or null when we have not asked yet */
	stars: Array<number | null>;
	/** Versions released on GitHub, or null when unknown */
	versions: Array<number | null>;
	/** Plugins with the same number come from the same GitHub account. 0 for an account's only one. */
	maker: number[];
}

/** A plugin that may get its name in the picture */
export interface SkyStar {
	at: number;
	name: string;
}

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE = DIGITS.length;
const HIGHEST = BASE * BASE - 1;

/** Few plugins have fewer downloads than this in total, so the picture starts here */
export const SKY_FLOOR = 10;

/** Each step up multiplies the downloads. From 0, for at most `floor` downloads, to 1 for `top`. */
export const skyHeight = (downloads: number, top: number, floor = SKY_FLOOR) =>
	Math.log10(Math.max(1, downloads / floor)) / Math.log10(Math.max(10, top / floor));

export const packHeights = (heights: number[]): string =>
	heights
		.map((height) => {
			const value = Math.round(height * HIGHEST);
			return DIGITS[Math.floor(value / BASE)] + DIGITS[value % BASE];
		})
		.join('');

export const unpackHeights = (packed: string): number[] =>
	Array.from(
		{ length: packed.length / 2 },
		(_, i) => (DIGITS.indexOf(packed[2 * i]) * BASE + DIGITS.indexOf(packed[2 * i + 1])) / HIGHEST
	);

/** Which plugins belong to a selection, six to a character */
export function packMembers(positions: number[], count: number): string {
	const bits = new Uint8Array(Math.ceil(count / 6));
	for (const at of positions) bits[Math.floor(at / 6)] |= 1 << at % 6;
	return Array.from(bits, (value) => DIGITS[value]).join('');
}

export const unpackMembers = (packed: string, count: number): boolean[] =>
	Array.from(
		{ length: count },
		(_, at) => ((DIGITS.indexOf(packed[Math.floor(at / 6)]) >> at % 6) & 1) === 1
	);
