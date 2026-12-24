/**
 * Two-by-twos: plugins that compete, on the two scales that set them apart, from 1 to 10.
 *
 * Each file in src/lib/data/two-by-two covers a category, or the subcategory it is named after. It
 * holds the steps of both scales, the scores and the maker's words behind each score.
 * docs/charts.md says when a category gets one and how to score.
 * scripts/generate-page-data.ts joins them with the current names, and leaves out plugins that are no
 * longer listed or that Observatory blocks (docs/blocked-plugins.md).
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import fs from 'fs';
import { isBlocked } from './blocked-plugins';

export interface Scale {
	name: string;
	/** Starts the score in the tip, as in "Setup 3 of 10" */
	short: string;
	low: string;
	high: string;
	/** What each score from 1 to 10 means */
	rungs: string[];
}

export interface ScoredPlugin {
	id: string;
	x: number;
	y: number;
	/** Index in `groups`, which decides the color */
	group: number;
}

interface Evidence {
	/** Both answers in a sentence that follows the plugin's name, as in "does the work itself" */
	stands: string;
	xWhy: string;
	yWhy: string;
	/** Our translations, when the maker's words are in another language */
	xWhyEnglish?: string;
	yWhyEnglish?: string;
	/** Set when `yWhy` lists what was counted and is not a quote */
	yCounted?: boolean;
}

/** All that the chart needs */
export interface TwoByTwoChart<P = ScoredPlugin> {
	/** The page of this category shows the chart with its evidence, unless it covers a subcategory */
	category: string;
	/** Where it stands on that page */
	anchor: string;
	/** Set when the chart covers a subcategory, whose page then shows it */
	subcategory?: string;
	/** What the plugins of that subcategory are, as in "search plugins" */
	among?: string;
	/** Asks what the colors answer. Empty when there is one group. */
	key: string;
	groups: string[];
	x: Scale;
	y: Scale;
	/** Name and description of each quarter: top left, top right, bottom left, bottom right */
	corners: Array<[string, string]>;
	plugins: P[];
}

export type NamedPlugin = ScoredPlugin & { name: string };

/** For the page of the category or subcategory. The texts hold links as HTML, written by us. */
export interface TwoByTwo extends TwoByTwoChart<NamedPlugin & Evidence> {
	title: string;
	/** Day the scores were last checked against what the makers say */
	checked: string;
	account: string[];
	why: string[];
}

const FOLDER = 'src/lib/data/two-by-two';

/** Every two-by-two by subcategory or category, with the plugins that `nameOf` knows, in the order of `weekOf` */
export function readTwoByTwos(
	nameOf: (id: string) => string | undefined,
	weekOf: (id: string) => number | null
): Map<string, TwoByTwo> {
	return new Map(
		fs.readdirSync(FOLDER).map((file) => {
			const { plugins, ...rest } = JSON.parse(
				fs.readFileSync(`${FOLDER}/${file}`, 'utf-8')
			) as Omit<TwoByTwo, 'plugins' | 'anchor'> & { plugins: Array<ScoredPlugin & Evidence> };
			const named = plugins
				.flatMap((plugin) => {
					const name = nameOf(plugin.id);
					return name === undefined || isBlocked(plugin) ? [] : [{ ...plugin, name }];
				})
				.sort((a, b) => (weekOf(b.id) ?? 0) - (weekOf(a.id) ?? 0));
			const id = rest.subcategory ?? rest.category;
			return [id, { ...rest, anchor: `apart-${id}`, plugins: named }];
		})
	);
}

/** What the page of one scored plugin shows: the chart, and where the plugin stands on it */
export type OwnTwoByTwo = TwoByTwoChart<NamedPlugin> & { stands: string };

/** Only what the chart draws, without the evidence */
export const chartOnly = ({ category, subcategory, anchor, among, key, groups, x, y, corners, plugins }: TwoByTwo) =>
	({
		category,
		subcategory,
		anchor,
		among,
		key,
		groups,
		x,
		y,
		corners,
		plugins: plugins.map(({ id, name, x, y, group }) => ({ id, name, x, y, group }))
	}) satisfies TwoByTwoChart<NamedPlugin>;
