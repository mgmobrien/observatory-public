/**
 * The homepage's second chart: plugins by downloads beside the same plugins by how many public
 * vaults have them turned on. See "In use" in docs/charts.md.
 */
import { ordinal } from './plugin-opening';

/** How recently a vault was changed to count */
export const USE_RANGES = ['quarter', 'year', 'all'] as const;
export type UseRange = (typeof USE_RANGES)[number];
export const USE_RANGE: UseRange = 'quarter';
const WHICH: Record<UseRange, string> = {
	quarter: 'public vaults updated in the last 3 months',
	year: 'public vaults updated in the last year',
	all: 'all public vaults'
};

/** src/lib/data/vault-use.json, made by collect_vault_use.py */
export interface VaultUse {
	collected: string;
	/** Vaults counted, by how recently they were changed */
	vaults: Record<UseRange, number>;
	/** Of those, the ones with the plugin turned on */
	plugins: Record<string, Record<UseRange, number>>;
}

export interface UsedPlugin {
	id: string;
	name: string;
	/** In the last year */
	downloads: number;
	vaults: Record<UseRange, number>;
}

export interface InUse {
	collected: string;
	vaults: Record<UseRange, number>;
	/** Most downloaded first */
	plugins: UsedPlugin[];
	/** Vaults on /loadouts */
	shared: number;
}

/** Rows that still fit on a phone's screen */
const MOST = 15;

export const prepareInUse = (
	{ collected, vaults, plugins }: VaultUse,
	downloadsOf: (id: string) => { name: string; downloads: number } | null,
	shared: number
): InUse => ({
	collected,
	vaults,
	plugins: Object.entries(plugins)
		.flatMap(([id, vaults]) => {
			const plugin = downloadsOf(id);
			return plugin ? [{ id, ...plugin, vaults }] : [];
		})
		.sort((a, b) => b.downloads - a.downloads)
		.slice(0, MOST),
	shared
});

/** The place of each plugin by use, from 0, in the order of `plugins` */
export function placesByUse(plugins: UsedPlugin[], range: UseRange): number[] {
	const order = plugins.map((_, i) => i).sort((a, b) => plugins[b].vaults[range] - plugins[a].vaults[range] || a - b);
	return plugins.map((_, i) => order.indexOf(i));
}

export type Shift = 'higher' | 'lower' | 'same';
/** One place up or down is no difference worth a color */
export const shiftOf = (byDownloads: number, byUse: number): Shift =>
	byDownloads - byUse > 1 ? 'higher' : byUse - byDownloads > 1 ? 'lower' : 'same';
export const SHIFTS: Array<{ id: Shift; label: string }> = [
	{ id: 'higher', label: 'Higher by use' },
	{ id: 'lower', label: 'Lower by use' },
	{ id: 'same', label: 'Similar' }
];

export const USE_TITLE = "Most downloaded isn't always most used";

/** Which of these stands the most places higher by use than by downloads */
export const climberOf = (places: number[]): number =>
	places.reduce((best, to, i) => (i - to > best - places[best] ? i : best), 0);

/** The plugin that climbs the most, in words. Beside a chart that says which vaults it counts, `where` can go. */
export function describeUse(plugins: UsedPlugin[], range: UseRange, where = true): string {
	const places = placesByUse(plugins, range);
	const first = climberOf(places);
	const byDownloads = first === plugins.length - 1 ? 'last' : ordinal(first + 1);
	return `${plugins[first].name} is ${byDownloads} of these ${plugins.length} by downloads, but ${ordinal(places[first] + 1)} by use${where ? ` in ${WHICH[range]}` : ''}`;
}

/** With a decimal only where one is needed to tell millions apart */
export const downloadsText = (count: number): string =>
	count < 999_500 ? `${Math.round(count / 1000)}K` : `${(count / 1e6).toFixed(1)}M`;

export function shareText(count: number, of: number): string {
	const percent = (count / of) * 100;
	return `${percent < 9.95 ? percent.toFixed(1) : Math.round(percent)}%`;
}
