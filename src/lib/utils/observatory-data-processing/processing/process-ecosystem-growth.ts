// Counts the plugins tracked on each collection day, and what changed in the latest week, for
// the homepage.
import fs from 'fs';
import { join } from 'path';
import { isBlocked, withoutBlocked } from './blocked-plugins';
import { summarizeWeek } from './summarize-week';

const RAW_DIR = join(process.cwd(), 'src/lib/data/observatory-raw');
const DOWNLOADS_DIR = join(RAW_DIR, 'obsidian-plugins-downloads');
const METADATA_DIR = join(RAW_DIR, 'obsidian-plugins-metadata');
const OUTPUT_DIR = join(process.cwd(), 'static/observatory');
const OUTPUT_FILE = join(OUTPUT_DIR, 'ecosystem-growth.json');
const WEEK_FILE = join(OUTPUT_DIR, 'this-week.json');

function listDates(dir: string, prefix: string): string[] {
	return fs
		.readdirSync(dir)
		.filter((file) => file.startsWith(prefix) && file.endsWith('.json'))
		.map((file) => file.slice(prefix.length, -'.json'.length))
		.sort();
}

function readJson(dir: string, file: string) {
	return JSON.parse(fs.readFileSync(join(dir, file), 'utf-8'));
}

const readDownloads = (date: string) =>
	withoutBlocked<any>(readJson(DOWNLOADS_DIR, `downloads-${date}.json`));

/** Every plugin that was in the lists read so far */
const everListed = new Set<string>();
const listsRead = new Set<string>();

function readListed(date: string): Array<{ id: string }> {
	const listed = readJson(METADATA_DIR, `metadata-${date}.json`).filter(
		(plugin: { id: string; repo?: string }) => !isBlocked(plugin)
	);
	listsRead.add(date);
	for (const { id } of listed) everListed.add(id);
	return listed;
}

function processData() {
	const downloadDates = listDates(DOWNLOADS_DIR, 'downloads-');
	const metadataDates = listDates(METADATA_DIR, 'metadata-');
	const metadataDateSet = new Set(metadataDates);
	const latestDownloadDate = downloadDates[downloadDates.length - 1];
	const latestMetadataDate = metadataDates[metadataDates.length - 1];

	/** The first day each plugin had download data */
	const firstSeen = new Map<string, string>();

	// A plugin counts as tracked when it is listed in the community directory and has download
	// data, as in plugin-directory.json. Days without a directory snapshot use download data alone.
	const history = downloadDates
		.map((date) => {
			const downloads = readDownloads(date);
			for (const id of Object.keys(downloads)) {
				if (!firstSeen.has(id)) firstSeen.set(id, date);
			}
			const metadataDate =
				date === latestDownloadDate ? latestMetadataDate : metadataDateSet.has(date) ? date : null;
			const count = metadataDate
				? readListed(metadataDate).filter(({ id }) => downloads[id]).length
				: Object.keys(downloads).length;
			return { date, count };
		})
		// A few early snapshots are empty
		.filter(({ count }) => count > 0);

	// Now and then Obsidian counts a plugin for a day that never gets into its list. The site has no
	// page and no record of it, so it doesn't count as new.
	// The lists that weren't needed above can hold plugins that no other list does.
	for (const date of metadataDates) if (!listsRead.has(date)) readListed(date);
	for (const id of firstSeen.keys()) if (!everListed.has(id)) firstSeen.delete(id);

	fs.writeFileSync(
		OUTPUT_FILE,
		JSON.stringify(
			{
				lastUpdated: new Date().toISOString(),
				pluginCount: history[history.length - 1].count,
				history
			},
			null,
			2
		)
	);

	const directory = readListed(latestMetadataDate);
	// A plugin has a page once it is classified
	const classified = readJson(OUTPUT_DIR, 'plugin-classifications.json');

	fs.writeFileSync(
		WEEK_FILE,
		JSON.stringify(
			summarizeWeek({
				dates: downloadDates,
				firstSeen,
				directory: directory
					.filter(({ id }) => classified[id])
					.map(({ id }) => ({ id, ...classified[id] })),
				readListed: (date) => {
					const listDate = date === latestDownloadDate ? latestMetadataDate : date;
					return listDate === latestMetadataDate || metadataDateSet.has(listDate)
						? readListed(listDate).map(({ id }) => id)
						: null;
				},
				readDownloads
			}),
			null,
			2
		)
	);
}

processData();
