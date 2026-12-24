import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { describe } from '../../../server/plugin-profiles';
import { fillTotals } from './download-history';
import { withoutBlocked } from './blocked-plugins';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Paths
const RAW_DATA_DIR = join(process.cwd(), 'src/lib/data/observatory-raw/obsidian-plugins-downloads');
const METADATA_DIR = join(process.cwd(), 'src/lib/data/observatory-raw/obsidian-plugins-metadata');
const CLASSIFICATIONS_FILE = join(process.cwd(), 'static/observatory/plugin-classifications.json');
const CATEGORIES_FILE = join(
	process.cwd(),
	'src/lib/data/observatory-derived/categories/categories.json'
);
const OUTPUT_FILE = join(process.cwd(), 'static/observatory/top-plugins.json');

async function processData() {
	// Get and sort all download data files
	const files = fs
		.readdirSync(RAW_DATA_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort();

	// Get metadata and classifications
	const latestMetadataFile = fs
		.readdirSync(METADATA_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort()
		.pop();
	const metadata = JSON.parse(fs.readFileSync(join(METADATA_DIR, latestMetadataFile), 'utf-8'));
	const classifications = JSON.parse(fs.readFileSync(CLASSIFICATIONS_FILE, 'utf-8'));
	const categoriesData = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf-8'));
	const categoryNames = categoriesData.categories.reduce(
		(acc: Record<string, string>, cat: any) => {
			acc[cat.id] = cat.name;
			return acc;
		},
		{}
	);

	// Get latest download data
	const latestFile = files[files.length - 1];
	const latestData = withoutBlocked<any>(
		JSON.parse(fs.readFileSync(join(RAW_DATA_DIR, latestFile), 'utf-8'))
	);

	// Get overall top 7
	const overallTop = Object.entries(latestData)
		.sort(([, a]: any, [, b]: any) => b.downloads - a.downloads)
		.slice(0, 7);

	// Group plugins by category
	const pluginsByCategory = Object.entries(latestData).reduce(
		(acc, [pluginId, data]: any) => {
			const category = classifications[pluginId]?.category || 'uncategorized';
			if (!acc[category]) acc[category] = [];
			acc[category].push([pluginId, data]);
			return acc;
		},
		{} as Record<string, any[]>
	);

	// Get top 7 per category
	const topPerCategory = Object.entries(pluginsByCategory).flatMap(([category, plugins]) => {
		return plugins.sort(([, a]: any, [, b]: any) => b.downloads - a.downloads).slice(0, 7);
	});

	// Create a Set of unique plugin IDs to process
	const selectedPluginIds = new Set([
		...overallTop.map(([id]) => id),
		...topPerCategory.map(([id]) => id)
	]);

	// Build birthdate index from metadata files
	const metadataFiles = fs
		.readdirSync(METADATA_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort();

	const birthdates = new Map<string, string>();
	for (const file of metadataFiles) {
		const date = file.replace('metadata-', '').replace('.json', '');
		const data = JSON.parse(fs.readFileSync(join(METADATA_DIR, file), 'utf-8'));
		data.forEach((plugin: any) => {
			if (!birthdates.has(plugin.id)) {
				birthdates.set(plugin.id, date);
			}
		});
	}

	// Read all files once to get complete date range
	const allData = files.map((file) => ({
		date: file.replace('downloads-', '').replace('.json', ''),
		data: JSON.parse(fs.readFileSync(join(RAW_DATA_DIR, file), 'utf-8'))
	}));

	// Process selected plugins
	const pluginData = Array.from(selectedPluginIds).map((pluginId) => {
		const latest = latestData[pluginId];

		// Get birthdate from metadata index
		const birthdate = birthdates.get(pluginId);

		// Get download points only from birth onwards
		const daysSinceBirth = allData.filter(({ date }) => date >= (birthdate || ''));
		const downloadPoints = fillTotals(
			daysSinceBirth.map(({ date }) => date),
			daysSinceBirth.map(({ data }) => data[pluginId]?.downloads)
		);

		const metadataEntry = metadata[pluginId] || {};
		const classificationEntry = classifications[pluginId] || {};
		const categoryId = classificationEntry.category || 'uncategorized';

		return {
			id: pluginId,
			name: classificationEntry.name || metadataEntry.name || pluginId,
			category: {
				id: categoryId,
				name: categoryNames[categoryId] || 'uncategorized'
			},
			description: describe(pluginId, classificationEntry.description),
			totalDownloads: latest.downloads,
			birthdate,
			data: downloadPoints
		};
	});

	// Create output data structure with overall top 7 marked
	const outputData = {
		lastUpdated: new Date().toISOString(),
		plugins: pluginData,
		topOverall: new Set(overallTop.map(([id]) => id))
	};

	// Write to file
	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(outputData, null, 2));
}

// Export and run
processData().catch(console.error);
