// Writes src/lib/data/observatory-derived/newest-counts.json from Obsidian's daily counts.
// See src/lib/newest-counts.ts. Run it after process-plugin-versions-by-category.ts.
import fs from 'fs';
import { join } from 'path';
import type { NewestCountsFile } from '../../../newest-counts';
import { KeptVersions, compareVersions, encodeCounts } from '../../plugin-history';
import { inWorker, THREADS } from '../../../../../scripts/build-data/workers';
import type { DaysInput, DownloadsEntry, PluginDays } from './download-days';

const DOWNLOADS_DIR = 'src/lib/data/observatory-raw/obsidian-plugins-downloads';
const HISTORY_DIR = 'static/observatory/plugin-history';
const RECORD_FILES = ['departed-plugins', 'uncategorized-plugins', 'blocked-plugins'].map(
	(name) => `static/observatory/${name}.json`
);
const OUTPUT = 'src/lib/data/observatory-derived/newest-counts.json';
const HIGHEST_VERSIONS = 10;

const pluginsIn = (file: string): string[] =>
	Object.keys(JSON.parse(fs.readFileSync(file, 'utf-8')).plugins);

/** Splits files into runs of neighbours that take about as long to read, one for each thread */
function splitBySize(paths: string[]): string[][] {
	const sizes = paths.map((path) => fs.statSync(path).size);
	const share = sizes.reduce((sum, size) => sum + size, 0) / THREADS;
	const parts: string[][] = Array.from({ length: THREADS }, () => []);
	let before = 0;
	for (const [i, path] of paths.entries()) {
		parts[Math.min(THREADS - 1, Math.floor(before / share))].push(path);
		before += sizes[i];
	}
	return parts.filter((part) => part.length);
}

interface Counts {
	/** Day by day. Null where the plugin has no total. */
	totals: Array<number | null>;
	left: Array<[number, number]>;
	firstSeen: Map<string, string>;
	versions: KeptVersions;
	newest: { day: number; entry: DownloadsEntry };
}

const files = fs
	.readdirSync(DOWNLOADS_DIR)
	.filter((file) => /^downloads-\d{4}-\d{2}-\d{2}\.json$/.test(file))
	.sort();
const dates = files.map((file) => file.slice('downloads-'.length, -'.json'.length));
const blocked = new Set(pluginsIn(RECORD_FILES[2]));
const ids = new Set([
	...fs.readdirSync(HISTORY_DIR).flatMap((file) => pluginsIn(join(HISTORY_DIR, file))),
	...RECORD_FILES.flatMap(pluginsIn)
]);

// The first files are far smaller than the last ones, so equal numbers of them would not be equal work
const parts = splitBySize(files.map((file) => join(DOWNLOADS_DIR, file)));
const threads = await Promise.all(
	parts.map((files) =>
		inWorker<DaysInput, Map<string, PluginDays>>(
			'../../src/lib/utils/observatory-data-processing/processing/download-days.ts',
			{ files, ids }
		)
	)
);

const all = new Map<string, Counts>();
let start = 0;
for (const [i, plugins] of threads.entries()) {
	for (const [id, { days, totals, entries }] of plugins) {
		let counts = all.get(id);
		if (!counts) {
			counts = {
				totals: [],
				left: [],
				firstSeen: new Map(),
				versions: new KeptVersions(),
				newest: { day: 0, entry: {} }
			};
			all.set(id, counts);
		}
		for (let at = 0; at < days.length; at++) {
			const day = start + days[at];
			const entry = entries.get(at);
			// A few entries, mostly from 2022, list versions but no total
			const counted = !Number.isNaN(totals[at]);
			if (entry) {
				if (counted) {
					const before = counts.versions.total;
					const change = counts.versions.next(entry) - before;
					if (change) counts.left.push([day, change]);
				}
				for (const key in entry) {
					if (key === 'downloads' || key === 'updated') continue;
					if (!counts.firstSeen.has(key)) counts.firstSeen.set(key, dates[day]);
				}
				counts.newest = { day, entry };
			}
			if (counted) counts.totals[day] = totals[at];
		}
	}
	start += parts[i].length;
}

const result: NewestCountsFile = { dates, plugins: {}, blocked: {} };
for (const id of [...all.keys()].sort()) {
	const { totals, left, firstSeen, newest } = all.get(id)!;
	const { downloads, updated, ...versions } = newest.entry;
	result.plugins[id] = {
		total: downloads ?? null,
		updated: updated || undefined,
		last: newest.day === dates.length - 1 ? undefined : dates[newest.day],
		versions: Object.keys(versions).length,
		highest: Object.keys(versions)
			.sort((a, b) => compareVersions(b, a))
			.slice(0, HIGHEST_VERSIONS)
			.map((version) => [version, firstSeen.get(version)!, versions[version]])
	};
	if (!blocked.has(id)) continue;
	const start = Math.max(0, totals.findIndex((total) => total !== undefined && total !== null));
	result.blocked[id] = {
		start,
		counts: encodeCounts(Array.from(totals.slice(start), (total) => total ?? null)),
		left: left.length ? left.map(([day, change]) => [day - start, change]) : undefined
	};
}

// One plugin per line, so the daily commit only touches the lines that changed
const lines = (entries: object) =>
	Object.entries(entries)
		.map(([id, value]) => `${JSON.stringify(id)}:${JSON.stringify(value)}`)
		.join(',\n');
fs.writeFileSync(
	OUTPUT,
	`{"dates":${JSON.stringify(dates)},\n"plugins":{\n${lines(result.plugins)}\n},\n"blocked":{\n${lines(result.blocked)}\n}}\n`
);
console.log(`Newest counts of ${all.size} plugins, through ${dates.at(-1)}`);
