/**
 * The plugins a visitor follows at /following.
 *
 * The list lives only in the page's address, after the "#", which browsers never send to a server.
 * The page therefore fetches one file about every plugin instead of asking for the chosen ones, and
 * src/routes/+layout.svelte cuts the "#" off before the address reaches the visit counter.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { toDate, toDay } from './downloads/series';
import { hasEveryWord, normalize, searchWords } from './search/words';
import { latestIsClear, newReleases, type PluginHistory } from './utils/plugin-history';

/** Days in the strip of new versions */
export const RELEASE_DAYS = 30;

export interface FollowedPlugin {
	id: string;
	name: string;
	author: string;
	/** GitHub login in lowercase, when the maker has a page */
	maker?: string;
	/** Known downloads in the last seven days, or null */
	week: number | null;
	/** On the week before, over the days counted in both. 0.1 is 10% more. */
	change: number | null;
	/** Days that are missing from `week` */
	uncounted?: number;
	/** Newest version and the day it first appeared in Obsidian's counts. Missing when unclear. */
	latest?: Release;
	/** New versions in the last RELEASE_DAYS days, oldest first, at most one a day */
	releases?: Release[];
	/** Only given with `releases`, for the links to their notes */
	repo?: string;
	/** Day of the first count, for a plugin too new to compare its week with the one before */
	since?: string;
	/** Last day in Obsidian's list, for a plugin that has left it */
	lastListed?: string;
}

/** [version, day it first appeared] */
export type Release = [string, string];

/** The file for the page is packed, as PackedFollowingData. Most downloaded first and departed plugins last */
export interface FollowingData {
	dataDate: string;
	plugins: FollowedPlugin[];
}

const PREFIX = '#plugins=';

export function readPicks(hash: string): string[] {
	if (!hash.startsWith(PREFIX)) return [];
	const ids = hash
		.slice(PREFIX.length)
		.split(',')
		.map((id) => {
			try {
				return decodeURIComponent(id).trim();
			} catch {
				return '';
			}
		});
	return [...new Set(ids.filter(Boolean))];
}

export function writePicks(ids: string[]): string {
	return ids.length ? PREFIX + ids.map(encodeURIComponent).join(',') : '';
}

/** The newest version, and those that came out from the day `since` on, at most one a day */
export function readReleases(
	history: PluginHistory,
	dates: string[],
	since: string
): Pick<FollowedPlugin, 'latest' | 'releases'> {
	const newVersions = newReleases(history.versions);
	const byDay = new Map<string, Release>();
	for (const release of newVersions) {
		const [, date] = release;
		if (date < since) continue;
		const day = dates.indexOf(date) - history.start;
		// A version that was there when counts began or resumed can be older than that day
		if (day > 0 && history.counts[day - 1] != null) byDay.set(date, release);
	}
	return {
		latest: latestIsClear(history.versions) ? newVersions.at(-1) : undefined,
	 releases: byDay.size ? [...byDay.values()] : undefined };
}

/** One list per field instead of one object per plugin, which makes the file a fifth smaller */
export interface PackedFollowingData {
	dataDate: string;
	plugins: { [Field in keyof FollowedPlugin]-?: Array<FollowedPlugin[Field] | null> };
}

const FIELDS = [
	'id',
	'name',
	'author',
	'maker',
	'week',
	'change',
	'uncounted',
	'latest',
	'releases',
	'repo',
	'since',
	'lastListed'
] as const satisfies ReadonlyArray<keyof FollowedPlugin>;

export function packFollowing({ dataDate, plugins }: FollowingData): PackedFollowingData {
	const lists = FIELDS.map((field) => [field, plugins.map((plugin) => plugin[field] ?? null)]);
	return { dataDate, plugins: Object.fromEntries(lists) };
}

export function unpackFollowing({ dataDate, plugins }: PackedFollowingData): FollowingData {
	return {
		dataDate,
		plugins: plugins.id.map(
			(_, i) =>
				Object.fromEntries(
					FIELDS.map((field) => [field, plugins[field][i]]).filter(
						([field, value]) => value !== null || field === 'week' || field === 'change'
					)
				) as unknown as FollowedPlugin
		)
	};
}

/** The first of the `days` days that end on `dataDate` */
export const firstDay = (dataDate: string, days: number) => toDate(toDay(dataDate) - days + 1);

/** Plugins whose name, or name and author, holds every word. Keeps the order given. */
export function findPlugins(plugins: FollowedPlugin[], query: string, limit: number) {
	const words = searchWords(query);
	if (!words.length) return [];
	const phrase = normalize(query);
	const starts: FollowedPlugin[] = [];
	const others: FollowedPlugin[] = [];
	for (const plugin of plugins) {
		const name = normalize(plugin.name);
		if (name.startsWith(phrase)) starts.push(plugin);
		else if (hasEveryWord(`${name} ${normalize(plugin.author)}`, words)) others.push(plugin);
	}
	const exact = (plugin: FollowedPlugin) => (normalize(plugin.name) === phrase ? 0 : 1);
	return [...starts.sort((a, b) => exact(a) - exact(b)), ...others].slice(0, limit);
}

/** A line of Obsidian's debug info, such as "	3: Dataview v0.5.68" */
const DEBUG_LINE = /^\s*\d+:\s+(.+?)\s+v(\S+)\s*$/;

/**
 * Reads a pasted list of plugins: Obsidian's debug info, its community-plugins.json, or ids and
 * names on separate lines.
 */
export function readPluginList(text: string, plugins: FollowedPlugin[]) {
	let entries: Array<{ text: string; version?: string }> | undefined;
	try {
		const parsed = JSON.parse(text);
		if (Array.isArray(parsed)) {
			entries = parsed.filter((id) => typeof id === 'string').map((id) => ({ text: id }));
		}
	} catch {
		// Not JSON
	}
	if (!entries) {
		const lines = text.split(/\r?\n/);
		const debug = lines.flatMap((line) => {
			const match = line.match(DEBUG_LINE);
			return match ? [{ text: match[1], version: match[2] }] : [];
		});
		if (debug.length) entries = debug;
		else if (/^\s*Obsidian version:/m.test(text)) entries = [];
		else entries = lines.map((line) => ({ text: line.trim() })).filter(({ text }) => text);
	}

	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	const byName = new Map<string, FollowedPlugin[]>();
	for (const plugin of plugins) {
		const name = plugin.name.trim().toLowerCase();
		byName.set(name, [...(byName.get(name) ?? []), plugin]);
	}

	const found: string[] = [];
	const missing: string[] = [];
	for (const { text, version } of entries) {
		const named = byName.get(text.toLowerCase()) ?? [];
		// A few plugins share a name, and the installed version can tell which one it is
		const plugin =
			(version ? undefined : byId.get(text)) ??
			named.find(
				({ latest, releases }) =>
					version && [latest, ...(releases ?? [])].some((release) => release?.[0] === version)
			) ??
			named[0];
		if (plugin) found.push(plugin.id);
		else missing.push(text);
	}
	return { found: [...new Set(found)], missing: [...new Set(missing)] };
}

const DAYS_IN_WEEK = 7;

export const isThisWeek = (date: string, dataDate: string) =>
	date >= firstDay(dataDate, DAYS_IN_WEEK);

/** Newest version first, and plugins that left Obsidian's list last */
export function newestFirst(plugins: FollowedPlugin[]): FollowedPlugin[] {
	const day = ({ lastListed, latest }: FollowedPlugin) => (lastListed ? '' : (latest?.[1] ?? ''));
	return [...plugins].sort((a, b) => day(b).localeCompare(day(a)) || a.name.localeCompare(b.name));
}

/** What the page says first about someone's list */
export function followingHeadline(plugins: FollowedPlugin[], dataDate: string): string {
	const updated = plugins.filter(({ releases }) =>
		releases?.some(([, date]) => isThisWeek(date, dataDate))
	);
	if (plugins.length === 1) {
		const [{ name, lastListed }] = plugins;
		if (lastListed) return `${name} is no longer in Obsidian's list`;
		return updated.length
			? `${name} got a new version this week`
			: `${name} has no new version this week`;
	}
	if (!updated.length) return `None of your ${plugins.length} plugins got a new version this week`;
	if (updated.length === plugins.length) {
		return `All ${plugins.length} of your plugins got a new version this week`;
	}
	return `${updated.length} of your ${plugins.length} plugins got a new version this week`;
}

/** Plugins named one by one before the rest are only counted */
const NAMED = 5;
const LONGEST_NAME = 60;

/** What the page says after someone pastes a list */
export function describePaste(added: number, known: number, missing: string[]): string {
	if (!added && !known && !missing.length) {
		return "We couldn't find any plugins in that. Check that you copied all of the debug info, and that community plugins are turned on.";
	}
	const parts: string[] = [];
	if (added) parts.push(`We added ${added} ${added === 1 ? 'plugin' : 'plugins'} to your list.`);
	else if (known) parts.push('Those plugins are already in your list.');
	if (missing.length) {
		const names = missing
			.slice(0, NAMED)
			.map((name) => (name.length > LONGEST_NAME ? `${name.slice(0, LONGEST_NAME)}…` : name));
		const others = missing.length - names.length;
		if (others) names.push(`${others} ${others === 1 ? 'other' : 'others'}`);
		const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
		parts.push(
			`We don't track ${list}, perhaps because ${missing.length === 1 ? "it isn't" : "they aren't"} in Obsidian's own list.`
		);
	}
	return parts.join(' ');
}
