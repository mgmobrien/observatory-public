// src/lib/utils/observatory-data-processing/processing/process-plugin-versions-by-category.ts
import fs from 'fs';
import { join } from 'path';
import {
	pickNote,
	serializePluginRecords,
	type DepartedPlugin,
	type PluginRecord,
	type StoredDepartureNote,
	type UncategorizedPlugin
} from '../../../departed-plugins';
import type { BlockedFacts } from '../../../blocked-plugins';
import { isBlocked } from './blocked-plugins';
import { KeptVersions, encodeCounts, serializeHistoryFile, type PluginHistory } from '../../plugin-history';

const ROOT = process.cwd();

// Input paths
const DOWNLOADS_DIR = join(ROOT, 'src/lib/data/observatory-raw/obsidian-plugins-downloads');
const CATEGORIES_PATH = join(ROOT, 'src/lib/data/observatory-derived/categories/categories.json');
const CLASSIFICATIONS_PATH = join(ROOT, 'static/observatory/plugin-classifications.json');
const METADATA_DIR = join(ROOT, 'src/lib/data/observatory-raw/obsidian-plugins-metadata');
const REMOVED_DIR = join(ROOT, 'src/lib/data/observatory-raw/obsidian-plugins-removed');

// Output paths
const OUTPUT_DIR = join(ROOT, 'static/observatory/plugin-history');
const DEPARTED_PATH = join(ROOT, 'static/observatory/departed-plugins.json');
const NOTES_PATH = join(ROOT, 'src/lib/data/observatory-derived/departure-notes.json');
const UNCATEGORIZED_PATH = join(ROOT, 'static/observatory/uncategorized-plugins.json');
const BLOCKED_PATH = join(ROOT, 'static/observatory/blocked-plugins.json');

// Helper functions from original script
function isValidVersion(version: string): boolean {
	return /^\d+(\.\d+){1,3}(-[a-zA-Z0-9]+)?$/.test(version);
}

interface ListedPlugin {
	id: string;
	name: string;
	author?: string;
	description?: string;
	repo?: string;
}

/** What Obsidian's plugin list said about a plugin, and when */
interface Listing {
	firstListed: string;
	lastListed: string;
	/** The first copy of the list without the plugin since then, or null while it is listed */
	missingSince: string | null;
	/** The plugin's last entry */
	entry: ListedPlugin;
}

function listJsonFiles(dir: string) {
	return fs
		.readdirSync(dir)
		.filter((file) => file.endsWith('.json'))
		.sort();
}

function readListings() {
	const listings = new Map<string, Listing>();
	/** Plugins that only get a notice */
	const blocked = new Map<string, Listing>();
	let listDate = '';

	for (const file of listJsonFiles(METADATA_DIR)) {
		listDate = file.replace('metadata-', '').replace('.json', '');
		const entries: ListedPlugin[] = JSON.parse(
			fs.readFileSync(join(METADATA_DIR, file), 'utf-8')
		);

		for (const entry of entries) {
			const group = isBlocked(entry) ? blocked : listings;
			const firstListed = group.get(entry.id)?.firstListed ?? listDate;
			group.set(entry.id, { firstListed, lastListed: listDate, missingSince: null, entry });
		}
		for (const listing of [...listings.values(), ...blocked.values()]) {
			if (listing.lastListed !== listDate) listing.missingSince ??= listDate;
		}
	}

	if (!listDate) throw new Error('No metadata files found');
	return { listings, blocked, listDate };
}

/** Obsidian's newest list of removed plugins, with the day each plugin first appeared in it */
function readRemovals() {
	const firstSeen = new Map<string, string>();
	let newest: Array<{ id: string; reason?: string; issue?: string }> = [];

	for (const file of listJsonFiles(REMOVED_DIR)) {
		const date = file.replace('removed-', '').replace('.json', '');
		newest = JSON.parse(fs.readFileSync(join(REMOVED_DIR, file), 'utf-8'));
		for (const { id } of newest) if (!firstSeen.has(id)) firstSeen.set(id, date);
	}

	return new Map(newest.map((removal) => [removal.id, { ...removal, since: firstSeen.get(removal.id)! }]));
}

function processPlugin(
	pluginId: string,
	birthdate: string | undefined,
	allDailyData: { date: string; data: any }[]
): PluginHistory {
	const firstSeen = new Map<string, string>();
	const totals: Array<number | null> = [];
	const versions = new KeptVersions();
	const left: Array<[number, number]> = [];
	const start = Math.max(
		0,
		allDailyData.findIndex(({ data }) => data[pluginId]?.downloads != null)
	);

	allDailyData.forEach(({ date, data }, day) => {
		const pluginData = data[pluginId];

		for (const version of Object.keys(pluginData ?? {})) {
			if (isValidVersion(version) && !firstSeen.has(version)) {
				firstSeen.set(version, date);
			}
		}

		// History begins with the first count, whatever its versions are called
		if (day < start) return;
		if (pluginData?.downloads != null) {
			const before = versions.total;
			const change = versions.next(pluginData) - before;
			if (change) left.push([totals.length, change]);
		}
		totals.push(pluginData?.downloads ?? null);
	});

	// Drop the days after a plugin's last appearance
	while (totals.length > 0 && totals[totals.length - 1] === null) totals.pop();

	return {
		birthdate,
		versions: Array.from(firstSeen),
		start,
		counts: encodeCounts(totals),
		left: left.length ? left : undefined
	};
}

/** The last total Obsidian reported */
const lastTotal = (id: string, days: { date: string; data: any }[]): number | null =>
	days.findLast(({ data }) => data[id]?.downloads != null)?.data[id].downloads ?? null;

type Classification = { category?: string; tags?: string[]; description?: string };

/** Everything a page needs about a plugin that the category files leave out */
function processRecord(
	{ entry, firstListed }: Listing,
	{ category, tags, description }: Classification,
	allDailyData: { date: string; data: any }[]
): PluginRecord {
	const { id, name, author, repo } = entry;
	return {
		name,
		author: author ?? '',
		description: description ?? '',
		repo,
		category,
		tags: Array.isArray(tags) ? tags : [],
		totalDownloads: lastTotal(id, allDailyData),
		history: processPlugin(id, firstListed, allDailyData)
	};
}

function processDeparted(
	listings: Map<string, Listing>,
	classifications: Record<string, Classification>,
	allDailyData: { date: string; data: any }[]
): Record<string, DepartedPlugin> {
	const removals = readRemovals();
	const notes: StoredDepartureNote[] = JSON.parse(fs.readFileSync(NOTES_PATH, 'utf-8'));
	const listedByRepo = new Map<string, ListedPlugin>();
	for (const { entry, missingSince } of listings.values()) {
		if (!missingSince && entry.repo) listedByRepo.set(entry.repo.toLowerCase(), entry);
	}

	const departed: Record<string, DepartedPlugin> = {};
	for (const [id, listing] of listings) {
		const { entry, firstListed, lastListed, missingSince } = listing;
		if (!missingSince) continue;

		// A plugin listed again after its removal has since left for some other reason
		const removal = removals.get(id);
		const currentRemoval = removal && lastListed <= removal.since ? removal : undefined;
		const successor = entry.repo && listedByRepo.get(entry.repo.toLowerCase());

		departed[id] = {
			...processRecord(listing, classifications[id] ?? {}, allDailyData),
			firstListed,
			lastListed,
			missingSince,
			reason: currentRemoval?.reason,
			issue: currentRemoval?.issue,
			note: currentRemoval?.reason ? undefined : pickNote(notes, id, { firstListed, missingSince }),
			successor: successor ? { id: successor.id, name: successor.name } : undefined
		};
	}
	return departed;
}

async function main() {
	const { listings, blocked, listDate } = readListings();

	// Create output directory
	if (!fs.existsSync(OUTPUT_DIR)) {
		fs.mkdirSync(OUTPUT_DIR, { recursive: true });
	}

	// Load configurations
	const categoriesFile = JSON.parse(fs.readFileSync(CATEGORIES_PATH, 'utf-8'));
	const categories = categoriesFile.categories;

	const classifications = JSON.parse(fs.readFileSync(CLASSIFICATIONS_PATH, 'utf-8'));

	// Load all daily download data into memory
	const downloadFiles = fs
		.readdirSync(DOWNLOADS_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort();

	const allDailyData = downloadFiles.map((file) => {
		const date = file.replace('downloads-', '').replace('.json', '');
		const data = JSON.parse(fs.readFileSync(join(DOWNLOADS_DIR, file), 'utf-8'));
		return { date, data };
	});

	// Initialize category data structure
	const categoryData: Record<string, Record<string, PluginHistory>> = {};
	Object.values(categories).forEach((category: any) => {
		categoryData[category.id] = {};
	});

	// Process all plugins and group by category
	const plugins = Object.keys(classifications).filter((pluginId) => listings.get(pluginId)?.missingSince === null);
	let processedCount = 0;

	for (const pluginId of plugins) {
		const category = classifications[pluginId]?.category;

		if (!category) {
			console.error(`No category found for plugin: ${pluginId}`);
			continue;
		}

		if (!categoryData[category]) {
			console.error(`Category container not found: ${category}`);
			continue;
		}

		try {
			const birthdate = listings.get(pluginId)?.firstListed;
			categoryData[category][pluginId] = processPlugin(pluginId, birthdate, allDailyData);
			processedCount++;
		} catch (error) {
			console.error(`Error processing ${pluginId}:`, error);
		}
	}

	const dates = allDailyData.map(({ date }) => date);

	// Write category files
	Object.entries(categoryData).forEach(([category, data]) => {
		const outputFile = join(OUTPUT_DIR, `${category}.json`);
		try {
			fs.writeFileSync(outputFile, serializeHistoryFile({ dates, plugins: data }));
		} catch (error) {
			console.error(`Error writing ${category}.json:`, error);
		}
	});

	const departed = processDeparted(listings, classifications, allDailyData);
	fs.writeFileSync(DEPARTED_PATH, serializePluginRecords({ listDate, dates, plugins: departed }));

	// Classification can fail or run out of budget. These plugins need pages all the same.
	const uncategorized: Record<string, UncategorizedPlugin> = {};
	for (const [id, listing] of listings) {
		const classification = classifications[id];
		if (listing.missingSince || categoryData[classification?.category]) continue;
		uncategorized[id] = {
			...processRecord(listing, { ...classification, category: undefined }, allDailyData),
			firstListed: listing.firstListed
		};
	}
	fs.writeFileSync(
		UNCATEGORIZED_PATH,
		serializePluginRecords({ listDate, dates, plugins: uncategorized })
	);

	const facts: Record<string, BlockedFacts> = {};
	for (const [id, { entry, firstListed, lastListed, missingSince }] of blocked) {
		facts[id] = {
			name: entry.name,
			author: entry.author ?? '',
			repo: entry.repo,
			firstListed,
			lastListed: missingSince ? lastListed : undefined,
			totalDownloads: lastTotal(id, allDailyData)
		};
	}
	fs.writeFileSync(BLOCKED_PATH, `${JSON.stringify({ listDate, plugins: facts }, null, '\t')}\n`);
	console.log(`Uncategorized plugins: ${Object.keys(uncategorized).length}`);
	console.log(`Departed plugins: ${Object.keys(departed).length}, list of ${listDate}`);
}

main().catch(console.error);
