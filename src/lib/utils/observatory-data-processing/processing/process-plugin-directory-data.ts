// src/lib/utils/observatory-data-processing/processing/process-plugin-directory-data.ts
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { describe } from '../../../server/plugin-profiles';
import { buildDownloadHistory, listDownloadDates, readDownloadDays } from './download-history';
import { isBlocked } from './blocked-plugins';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Paths
const RAW_DATA_DIR = join(process.cwd(), 'src/lib/data/observatory-raw/obsidian-plugins-downloads');
const METADATA_DIR = join(process.cwd(), 'src/lib/data/observatory-raw/obsidian-plugins-metadata');
const CLASSIFICATIONS_FILE = join(process.cwd(), 'static/observatory/plugin-classifications.json');
const OUTPUT_FILE = join(process.cwd(), 'static/observatory/plugin-directory.json');

async function processData() {
	// Get and sort all files
	const metadataFiles = fs
		.readdirSync(METADATA_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort();

	// Get latest data
	const latestMetadataFile = metadataFiles.at(-1);

	const metadataArray = JSON.parse(
		fs.readFileSync(join(METADATA_DIR, latestMetadataFile || ''), 'utf-8')
	).filter((plugin: any) => !isBlocked(plugin));

	// Build birthdates index
	const birthdatesIndex = new Map<string, string>();

	// From oldest to newest, with the latest day too, or a plugin would have no date on its first day
	for (const file of metadataFiles) {
		const data = JSON.parse(fs.readFileSync(join(METADATA_DIR, file), 'utf-8'));
		const date = file.replace('metadata-', '').replace('.json', '');

		data.forEach((plugin: any) => {
			if (!birthdatesIndex.has(plugin.id)) {
				birthdatesIndex.set(plugin.id, date);
			}
		});
	}

	// Convert array to object keyed by plugin id
	const metadata = metadataArray.reduce((acc: Record<string, any>, plugin: any) => {
		acc[plugin.id] = plugin;
		return acc;
	}, {});

	const classifications = JSON.parse(fs.readFileSync(CLASSIFICATIONS_FILE, 'utf-8'));

	// Get latest download data. The full history is read because a plugin can return after
	// being missing for months.
	const downloadDates = listDownloadDates(RAW_DATA_DIR);
	const latestDate = downloadDates[downloadDates.length - 1];
	const latestDownloads = JSON.parse(
		fs.readFileSync(join(RAW_DATA_DIR, `downloads-${latestDate}.json`), 'utf-8')
	);
	const { daily } = buildDownloadHistory(
		readDownloadDays(RAW_DATA_DIR, downloadDates),
		new Set(Object.keys(metadata)),
		[latestDate]
	);

	// Process plugins
	const plugins = Object.entries(metadata)
		.filter(([id]) => latestDownloads[id])
		.map(([id, meta]: [string, any]) => {
			// Log when a plugin isn't in classifications
			if (!classifications[id]) {
				console.warn(`Plugin ${id} not found in classifications`);
			}

			// Calculate daily downloads
			const currentDownloads = latestDownloads[id]?.downloads || 0;
			const dailyDownloads = daily.get(latestDate)?.get(id) ?? 0;

			// Get birthdate from index
			const birthdate = birthdatesIndex.get(id);

			// Debug log the actual tags value we're getting
			const tagsValue = classifications[id]?.tags;
			if (tagsValue && !Array.isArray(tagsValue)) {
				console.warn(`Plugin ${id} has invalid tags structure:`, {
					tagsValue,
					classificationsEntry: classifications[id]
				});
			}

			// Obsidian's list mostly gives GitHub handles, so the name we have goes first
			const author = classifications[id]?.author ?? meta.author;

			return {
				id,
				name: meta.name,
				author,
				// Kept because people search for it
				listedAuthor: meta.author !== author ? meta.author : undefined,
				description: describe(id, classifications[id]?.description),
				downloads: currentDownloads,
				dailyDownloads,
				birthdate,
				category: classifications[id]?.category || 'uncategorized',
				alsoIn: classifications[id]?.alsoIn ?? [],
				subcategories: classifications[id]?.subcategories ?? [],
				tags: Array.isArray(tagsValue) ? tagsValue : [],
				lastUpdated: latestDownloads[id].updated
			};
		})
		.sort((a, b) => b.downloads - a.downloads);


	const outputData = {
		lastUpdated: new Date().toISOString(),
		plugins
	};

	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(outputData, null, 2));
}

processData().catch(console.error);
