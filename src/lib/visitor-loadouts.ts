/**
 * Whole loadouts that visitors send: the plugins they have turned on, with a reason for some. They
 * come through a form in the same public repository as the lines, see docs/visitor-lines.md.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { PLUGIN_ID, type KnownPlugin } from './shared-vaults';
import { FOR_AGENTS, isDay, isLogin, isMonth, LINES_REPO, MAX_TEXT, plain, type SavedLine } from './visitor-lines';

interface SavedPlugin {
	id: string;
	why?: string;
	/** A year or a month */
	since?: string;
	until?: string;
}

/** As saved in loadouts.json by the check in that repository */
export interface SavedLoadout {
	who: string;
	id: number;
	/** They work at System 3, which makes this site and Relay */
	ours?: true;
	date: string;
	issue: number;
	purpose?: string;
	plugins: SavedPlugin[];
	stopped?: SavedPlugin[];
}

export interface LoadoutPlugin extends SavedPlugin {
	/** Missing when we know no plugin by this id */
	name?: string;
	/** They help make it */
	maker?: true;
}

export interface LoadoutCard {
	who: string;
	ours?: true;
	date: string;
	purpose?: string;
	/** How many plugins are turned on, and how many of those come with a reason */
	plugins: number;
	reasons: number;
}

export interface LoadoutPageData extends LoadoutCard {
	/** They make plugins too, and have a page for that */
	isMaker?: true;
	issue: number;
	explained: LoadoutPlugin[];
	/** Turned on without a reason, by category, with the largest first */
	others: Array<{ category: { id: string; name: string }; plugins: LoadoutPlugin[] }>;
	/** Turned on, but not in Obsidian's directory */
	unlisted: LoadoutPlugin[];
	stopped: LoadoutPlugin[];
}

const MAX_PLUGINS = 400;

function readPlugins(list: unknown): SavedPlugin[] {
	if (!Array.isArray(list)) return [];
	const seen = new Set<string>();
	return list.slice(0, MAX_PLUGINS).flatMap((plugin) => {
		if (!plugin || typeof plugin !== 'object') return [];
		const { id, why, since, until } = plugin;
		if (typeof id !== 'string' || !PLUGIN_ID.test(id) || seen.has(id)) return [];
		seen.add(id);
		return [
			{
				id,
				...(plain(why, MAX_TEXT) && { why }),
				...(isMonth(since) && { since }),
				...(isMonth(until) && { until })
			}
		];
	});
}

/** The loadouts that are fit to show, newest first, with only the fields we know */
export function readLoadouts(file: unknown): SavedLoadout[] {
	if (!Array.isArray(file)) return [];
	const people = new Set<string>();
	return file
		.flatMap((loadout): SavedLoadout[] => {
			if (!loadout || typeof loadout !== 'object') return [];
			const { who, id, date, issue, purpose } = loadout;
			const plugins = readPlugins(loadout.plugins);
			const stopped = readPlugins(loadout.stopped);
			if (!isLogin(who) || !Number.isInteger(id) || !Number.isInteger(issue) || !isDay(date) || !plugins.length)
				return [];
			return [
				{
					who,
					id,
					...(loadout.ours === true && { ours: true as const }),
					date,
					issue,
					...(plain(purpose, MAX_TEXT) && { purpose }),
					plugins,
					...(stopped.length && { stopped })
				}
			];
		})
		.sort((a, b) => b.date.localeCompare(a.date) || b.issue - a.issue)
		.filter(({ who }) => !people.has(who.toLowerCase()) && people.add(who.toLowerCase()));
}

/**
 * The reasons as lines for the plugins' own pages. Those of people at System 3 stay on their
 * loadout, because we don't add lines about other people's plugins.
 */
export const linesOf = (loadouts: SavedLoadout[]): SavedLine[] =>
	loadouts
		.filter(({ ours }) => !ours)
		.flatMap(({ who, id, date, issue, plugins, stopped = [] }) =>
			(['use', 'left'] as const).flatMap((lane) =>
				(lane === 'use' ? plugins : stopped).flatMap(({ id: plugin, why, since, until }) =>
					why
						? [{ plugin, lane, text: why, ...(since && { since }), ...(until && { until }), who, id, loadout: true as const, date, issue }]
						: []
				)
			)
		);

/** By plugin, the people who have it turned on without saying why */
export function turnedOnBy(loadouts: SavedLoadout[]): Map<string, string[]> {
	const people = new Map<string, string[]>();
	for (const { who, ours, plugins } of loadouts)
		if (!ours) for (const { id, why } of plugins) if (!why) people.set(id, [...(people.get(id) ?? []), who]);
	return people;
}

const DAY = 86_400_000;
/** After this many days a page asks whether it is still right */
const OLD = 60;
export const isOld = (date: string, today: string) => Date.parse(today) - Date.parse(date) >= OLD * DAY;

/** Everything the pages show about the loadouts */
export function prepareLoadouts(
	saved: SavedLoadout[],
	known: (plugin: string) => (KnownPlugin & { owner?: string }) | undefined,
	/** Plugins we never show, src/lib/blocked-plugins.ts */
	blocked: ReadonlySet<string>,
	/** Logins in lowercase that have a page as a maker */
	makers: ReadonlySet<string> = new Set()
): LoadoutPageData[] {
	return saved.flatMap(({ who, ours, date, issue, purpose, plugins, stopped = [] }): LoadoutPageData[] => {
		const named = (list: SavedPlugin[]) =>
			list
				.filter(({ id }) => !blocked.has(id))
				.map((plugin): LoadoutPlugin & { known?: KnownPlugin } => {
					const found = known(plugin.id);
					return {
						...plugin,
						...(found && { name: found.name, known: found }),
						...(found?.owner?.toLowerCase() === who.toLowerCase() && { maker: true as const })
					};
				});
		const bare = ({ known: _, ...plugin }: LoadoutPlugin & { known?: KnownPlugin }): LoadoutPlugin => plugin;
		const on = named(plugins);
		if (!on.length) return [];
		const groups = new Map<string, LoadoutPageData['others'][number]>();
		for (const plugin of on) {
			if (plugin.why || !plugin.known?.listed) continue;
			const category = plugin.known.category ?? { id: '', name: 'Not sorted yet' };
			const group = groups.get(category.id) ?? { category, plugins: [] };
			group.plugins.push(bare(plugin));
			groups.set(category.id, group);
		}
		return [
			{
				who,
				ours,
				date,
				issue,
				...(makers.has(who.toLowerCase()) && { isMaker: true as const }),
				purpose,
				plugins: on.length,
				reasons: on.filter(({ why }) => why).length,
				explained: on.filter(({ why }) => why).map(bare),
				others: [...groups.values()].sort(
					(a, b) => b.plugins.length - a.plugins.length || a.category.name.localeCompare(b.category.name)
				),
				unlisted: on.filter((plugin) => !plugin.why && !plugin.known?.listed).map(bare),
				stopped: named(stopped).map(bare)
			}
		];
	});
}

export const cardOf = ({ who, ours, date, purpose, plugins, reasons }: LoadoutPageData): LoadoutCard => ({
	who,
	ours,
	date,
	purpose,
	plugins,
	reasons
});

export const loadoutPath = (who: string) => `/loadouts/from/${who.toLowerCase()}`;

/** What someone gives to their agent */
export const ASK_AGENT = `Read ${FOR_AGENTS}, then send my loadout: the plugins I have turned on in Obsidian, why I use them, and what I stopped using.`;
export const LOADOUT_FORM = `${LINES_REPO}/issues/new?template=5-loadout.yml`;
export const REMOVE_LOADOUT = `${LINES_REPO}/issues/new?template=6-remove-loadout.yml`;
