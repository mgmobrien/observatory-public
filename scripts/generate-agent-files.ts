// Generates the small, per-plugin files that agents read, plus a name lookup:
//
//   static/observatory/plugins/{id}.json          one plugin, a few KB
//   static/observatory/plugin-lookup/{xx}.json    names starting with the letters xx
//
// Runs as part of `npm run build`. The output is gitignored: about 12,000 files
// change every day, so they are rebuilt from committed data, not committed.
import fs from 'fs';
import { join } from 'path';
import type { DepartedPluginsFile, UncategorizedPluginsFile } from '../src/lib/departed-plugins';
import { decodeDownloads } from '../src/lib/utils/plugin-history';
import type { PluginHistoryFile } from '../src/lib/utils/plugin-history';
import type { NewestCounts, NewestCountsFile } from '../src/lib/newest-counts';
import { lookupKey, type PluginFile, type PluginLookupEntry } from '../src/lib/agent-files';
import {
	blockedPlugins,
	noticeSummary,
	shortNotice,
	type BlockedFacts
} from '../src/lib/blocked-plugins';
import { describe, describeAll } from '../src/lib/server/plugin-profiles';

const SITE_URL = 'https://observatory.md';
const NEWEST_FILE = 'src/lib/data/observatory-derived/newest-counts.json';
const CATEGORIES_FILE = 'src/lib/data/observatory-derived/categories/categories.json';
const DIRECTORY_FILE = 'static/observatory/plugin-directory.json';
const CLASSIFICATIONS_FILE = 'static/observatory/plugin-classifications.json';
const DEPARTED_FILE = 'static/observatory/departed-plugins.json';
const SUBCATEGORIES_FILE = 'src/lib/data/observatory-derived/categories/subcategories.json';
const UNCATEGORIZED_FILE = 'static/observatory/uncategorized-plugins.json';
const BLOCKED_FILE = 'static/observatory/blocked-plugins.json';
const HISTORY_DIR = 'static/observatory/plugin-history';
const PLUGINS_DIR = 'static/observatory/plugins';
const LOOKUP_DIR = 'static/observatory/plugin-lookup';

const DAILY_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

interface DirectoryPlugin {
	id: string;
	name: string;
	author: string;
	description: string;
	birthdate?: string;
	category: string;
	alsoIn?: string[];
	subcategories?: string[];
	tags: string[];
	lastUpdated?: number;
}

interface Observation {
	date: string;
	total: number;
	// Downloads of versions that Obsidian no longer counts by that day
	kept: number;
}

interface History {
	// Ascending. Only days on which the plugin was in Obsidian's stats file.
	observations: Observation[];
	/** The plugin's newest entry in the stats file */
	stats?: NewestCounts;
}

function readJson<T>(file: string): T {
	return JSON.parse(fs.readFileSync(file, 'utf-8'));
}

function daysBefore(date: string, days: number): string {
	return new Date(Date.parse(date) - days * DAY_MS).toISOString().slice(0, 10);
}

// New downloads since the last observation on or before `days` ago. A longer
// absence makes `since` earlier than asked, and the caller publishes that date.
function newDownloads(observations: Observation[], dataDate: string, days: number) {
	const start = daysBefore(dataDate, days);
	const from = observations.findLastIndex((o) => o.date <= start);
	if (from < 0) return null;
	let count = 0;
	// When Obsidian lowers a total, the downloads of that day are unknown, not negative
	for (let i = from + 1; i < observations.length; i++) {
		const [before, now] = [observations[i - 1], observations[i]];
		count += Math.max(0, now.total + now.kept - before.total - before.kept);
	}
	return { count, since: observations[from].date };
}

/** Puts each plugin's counts, which the site keeps by category, together with its newest entry */
function loadHistories(newest: NewestCountsFile) {
	const histories = new Map<string, History>();
	const add = (dates: string[], id: string, history: Parameters<typeof decodeDownloads>[1]) =>
		histories.set(id, {
			observations: decodeDownloads(dates, history).map(({ date, count, kept }) => ({
				date,
				total: count,
				kept: kept ?? 0
			})),
			stats: newest.plugins[id]
		});

	for (const file of fs.readdirSync(HISTORY_DIR)) {
		const { dates, plugins } = readJson<PluginHistoryFile>(join(HISTORY_DIR, file));
		if (dates.at(-1) !== newest.dates.at(-1)) throw new Error('The counts end on different days');
		for (const id in plugins) add(dates, id, plugins[id]);
	}
	for (const file of [DEPARTED_FILE, UNCATEGORIZED_FILE]) {
		const { dates, plugins } = readJson<DepartedPluginsFile>(file);
		for (const id in plugins) add(dates, id, plugins[id].history);
	}
	for (const id in newest.blocked) add(newest.dates, id, newest.blocked[id]);
	return histories;
}

function emptyDir(dir: string) {
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
}

const emptyHistory = (): History => ({ observations: [] });

function links(id: string, repo: string | undefined): PluginFile['links'] {
	return {
		page: `${SITE_URL}/plugins/${id}`,
		markdown: `${SITE_URL}/plugins/${id}.md`,
		repository: repo ? `https://github.com/${repo}` : null
	};
}

/** The part of a plugin's file that comes from its download history, up to `dataDate`. */
function measure({ observations, stats }: History, dataDate: string) {
	const byDate = new Map(observations.map((o) => [o.date, o]));

	const daily: PluginFile['daily'] = [];
	for (let i = DAILY_DAYS - 1; i >= 0; i--) {
		const date = daysBefore(dataDate, i);
		const now = byDate.get(date);
		const before = byDate.get(daysBefore(date, 1));
		const change = now && before ? now.total + now.kept - before.total - before.kept : -1;
		daily.push({ date, total: now?.total ?? null, new: change < 0 ? null : change });
	}

	const monthEnds = new Map(observations.map((o) => [o.date.slice(0, 7), o.total]));

	return {
		dataDate,
		lastUpdated: stats?.updated ? new Date(stats.updated).toISOString() : null,
		downloads: {
			total: stats?.total ?? null,
			lastDay: daily[daily.length - 1].new,
			last7Days: newDownloads(observations, dataDate, 7),
			last30Days: newDownloads(observations, dataDate, 30),
			last365Days: newDownloads(observations, dataDate, 365)
		},
		versions: {
			count: stats?.versions ?? 0,
			highest: (stats?.highest ?? []).map(([version, firstSeen, downloads]) => ({
				version,
				firstSeen,
				downloads
			}))
		},
		daily,
		monthly: Array.from(monthEnds, ([month, total]) => ({ month, total }))
	};
}

function writePlugin(file: PluginFile) {
	fs.writeFileSync(join(PLUGINS_DIR, `${file.id}.json`), JSON.stringify(file));
}

function main() {
	const directory = readJson<{ plugins: DirectoryPlugin[] }>(DIRECTORY_FILE).plugins;
	const classifications =
		readJson<Record<string, Omit<DirectoryPlugin, 'id'> & { repo?: string }>>(CLASSIFICATIONS_FILE);
	const categoryNames = new Map(
		readJson<{ categories: { id: string; name: string }[] }>(CATEGORIES_FILE).categories.map(
			(c) => [c.id, c.name]
		)
	);

	const subcategoryNames = new Map(
		readJson<{ id: string; name: string }[]>(SUBCATEGORIES_FILE).map((one) => [one.id, one.name])
	);
	const subcategoriesOf = (id: string) =>
		(classifications[id]?.subcategories ?? []).flatMap((id) => {
			const name = subcategoryNames.get(id);
			return name ? [{ id, name }] : [];
		});

	const newest = readJson<NewestCountsFile>(NEWEST_FILE);
	const dataDate = newest.dates.at(-1)!;
	const departed = readJson<DepartedPluginsFile>(DEPARTED_FILE);
	// Every plugin that Obsidian lists, including any that its stats leave out for now
	const uncategorized = readJson<UncategorizedPluginsFile>(UNCATEGORIZED_FILE);
	for (const records of [classifications, departed.plugins, uncategorized.plugins]) {
		describeAll(records);
	}
	for (const plugin of directory) plugin.description = describe(plugin.id, plugin.description);
	const listed = [
		...fs
			.readdirSync(HISTORY_DIR)
			.flatMap((file) => Object.keys(readJson<PluginHistoryFile>(join(HISTORY_DIR, file)).plugins)),
		...Object.keys(uncategorized.plugins)
	];
	const blocked = readJson<{ plugins: Record<string, BlockedFacts> }>(BLOCKED_FILE);
	const histories = loadHistories(newest);
	/** Total downloads of a plugin that the newest day has */
	const totalNow = (id: string) => (newest.plugins[id]?.last ? null : (newest.plugins[id]?.total ?? null));

	const ranked = directory
		.filter((p) => totalNow(p.id) !== null)
		.sort((a, b) => totalNow(b.id)! - totalNow(a.id)!);
	const categoryCounts = new Map<string, number>();
	const lookup = new Map<string, PluginLookupEntry[]>();

	emptyDir(PLUGINS_DIR);
	emptyDir(LOOKUP_DIR);

	// Plugins with the same total share a place
	// A plugin counts in every category that lists it, and is ranked here in its main one
	const ranks = new Map<string, { overall: number; inCategory: number }>();
	const last = new Map<string, { total: number; rank: number }>();
	const place = (list: string, position: number, total: number) => {
		const before = last.get(list);
		const rank = before?.total === total ? before.rank : position;
		last.set(list, { total, rank });
		return rank;
	};
	ranked.forEach(({ id, category }, index) => {
		const total = totalNow(id)!;
		const [inCategory] = [category, ...(classifications[id]?.alsoIn ?? [])].map((listedIn) => {
			const position = (categoryCounts.get(listedIn) ?? 0) + 1;
			categoryCounts.set(listedIn, position);
			return place(listedIn, position, total);
		});
		ranks.set(id, { overall: place('', index + 1, total), inCategory });
	});

	const addToLookup = (entry: PluginLookupEntry) => {
		const key = lookupKey(entry.name);
		if (!lookup.has(key)) lookup.set(key, []);
		lookup.get(key)!.push(entry);
	};
	const categoryOf = (id: string) => ({ id, name: categoryNames.get(id) ?? id });

	for (const plugin of ranked) {
		const { id, name, author, description, category, tags, birthdate } = plugin;
		const history = histories.get(id)!;
		writePlugin({
			id,
			name,
			author,
			description,
			category: categoryOf(category),
			subcategories: subcategoriesOf(id),
			departure: null,
			tags,
			links: links(id, classifications[id]?.repo),
			firstSeen: birthdate ?? history.observations[0]?.date ?? dataDate,
			rank: {
				...ranks.get(id)!,
				overallOf: ranked.length,
				inCategoryOf: categoryCounts.get(category)!
			},
			...measure(history, dataDate)
		});
		addToLookup({ id, name, author, downloads: totalNow(id) });
	}

	const inDirectory = new Set(ranked.map((plugin) => plugin.id));
	const withoutStats = listed.filter((id) => !inDirectory.has(id));
	for (const id of withoutStats) {
		const record = uncategorized.plugins[id];
		const { name, author, description, category, tags, repo, birthdate } = record
			? { ...record, birthdate: record.firstListed }
			: classifications[id];
		const history = histories.get(id) ?? emptyHistory();
		writePlugin({
			id,
			name,
			author,
			description,
			category: category ? categoryOf(category) : null,
			subcategories: subcategoriesOf(id),
			departure: null,
			tags: tags ?? [],
			links: links(id, repo),
			firstSeen: birthdate ?? history.observations[0]?.date ?? dataDate,
			rank: null,
			...measure(history, history.observations.at(-1)?.date ?? dataDate)
		});
		addToLookup({ id, name, author, downloads: history.stats?.total ?? null });
	}

	for (const [id, plugin] of Object.entries(departed.plugins)) {
		const { name, author, description, category, tags, repo, firstListed, totalDownloads } = plugin;
		const { lastListed, missingSince, reason, issue, note, successor } = plugin;
		const history = histories.get(id) ?? emptyHistory();
		writePlugin({
			id,
			name,
			author,
			description,
			category: category ? categoryOf(category) : null,
			subcategories: subcategoriesOf(id),
			departure: {
				firstListed,
				lastListed,
				missingSince,
				reason,
				issue,
				note,
				successor,
				listDate: departed.listDate
			},
			tags,
			links: links(id, repo),
			firstSeen: firstListed,
			rank: null,
			// Its numbers stop on the last day Obsidian counted it
			...measure(history, history.observations.at(-1)?.date ?? lastListed)
		});
		addToLookup({ id, name, author, downloads: totalDownloads, lastListed });
	}

	for (const [id, { name, author, repo, firstListed, lastListed }] of Object.entries(
		blocked.plugins
	)) {
		const history = histories.get(id) ?? emptyHistory();
		const main = blockedPlugins.get(id)?.page ?? id;
		const notice = blockedPlugins.get(main)?.notice;
		writePlugin({
			id,
			name,
			author,
			description: '',
			notice: {
				text: notice ? noticeSummary(notice) : null,
				original: notice?.original.id ?? null,
				evidence: notice?.evidence ?? [],
				page: `${SITE_URL}/plugins/${main}`
			},
			category: null,
			departure: null,
			tags: [],
			links: links(id, repo),
			firstSeen: firstListed,
			rank: null,
			...measure(history, history.observations.at(-1)?.date ?? lastListed ?? dataDate)
		});
		addToLookup({
			id,
			name,
			author,
			downloads: history.stats?.total ?? null,
			lastListed,
			notice: shortNotice(main)
		});
	}

	for (const [key, plugins] of lookup) {
		// Current plugins first, then departed ones, each by downloads
		plugins.sort(
			(a, b) =>
				Number(!!a.notice) - Number(!!b.notice) ||
				Number(!!a.lastListed) - Number(!!b.lastListed) ||
				(b.downloads ?? 0) - (a.downloads ?? 0)
		);
		fs.writeFileSync(join(LOOKUP_DIR, `${key}.json`), JSON.stringify({ dataDate, plugins }));
	}

	console.log(
		`Agent files generated: ${ranked.length} plugins, ${withoutStats.length} without current stats, ${Object.keys(departed.plugins).length} departed, ${lookup.size} lookup files, data through ${dataDate}`
	);
}

main();
