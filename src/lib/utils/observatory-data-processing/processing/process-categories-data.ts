import fs from 'fs';
import { join } from 'path';
import { buildDownloadHistory, listDownloadDates, readDownloadDays } from './download-history';
import { isBlocked } from './blocked-plugins';

interface CategoryData {
	id: string;
	name: string;
	description: string;
	pluginCount: number;
	totalDownloads: number;
	dailyDownloads: number;
	downloads: { last60Days: { date: string; count: number }[] };
	plugins: Array<{ id: string; name: string; downloads: number; dailyDownloads: number; birthdate?: string }>;
}

async function processData() {
	// Input paths
	const DOWNLOADS_DIR = join(
		process.cwd(),
		'src/lib/data/observatory-raw/obsidian-plugins-downloads'
	);
	const CLASSIFICATIONS_FILE = join(
		process.cwd(),
		'static/observatory/plugin-classifications.json'
	);
	const CATEGORIES_FILE = join(
		process.cwd(),
		'src/lib/data/observatory-derived/categories/categories.json'
	);
	const METADATA_DIR = join(
		process.cwd(),
		'src/lib/data/observatory-raw/obsidian-plugins-metadata'
	);
	const OUTPUT_FILE = join(process.cwd(), 'static/observatory/category-metrics.json');

	// Read input files
	const categoriesData = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf-8'));
	const classifications = JSON.parse(fs.readFileSync(CLASSIFICATIONS_FILE, 'utf-8'));

	// Build birthdate index
	const metadataFiles = fs
		.readdirSync(METADATA_DIR)
		.filter((file) => file.endsWith('.json'))
		.sort();
	const latestMetadataFile = metadataFiles[metadataFiles.length - 1];
	if (!latestMetadataFile) {
		throw new Error('No metadata files found');
	}
	const latestMetadata = JSON.parse(
		fs.readFileSync(join(METADATA_DIR, latestMetadataFile), 'utf-8')
	).filter((plugin: any) => !isBlocked(plugin));
	const currentPluginIds = new Set<string>(latestMetadata.map((plugin: any) => plugin.id));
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

	// Build daily downloads for the last 60 days. The full history is read because a plugin
	// can return after being missing for months.
	const downloadDates = listDownloadDates(DOWNLOADS_DIR);
	const recentDates = downloadDates.slice(-60);
	const latestDate = downloadDates[downloadDates.length - 1];
	const { totals, daily } = buildDownloadHistory(
		readDownloadDays(DOWNLOADS_DIR, downloadDates),
		currentPluginIds,
		recentDates
	);

	// Initialize category data structure
	const categoryData: CategoryData[] = categoriesData.categories.map((cat: any) => ({
		id: cat.id,
		name: cat.name,
		description: cat.description,
		pluginCount: 0,
		totalDownloads: 0,
		dailyDownloads: 0,
		downloads: {
			last60Days: []
		},
		plugins: []
	}));

	// Sum daily downloads per category
	const dailyDownloadsByCategory = new Map<string, { date: string; count: number }[]>(
		categoryData.map((cat) => [cat.id, []])
	);

	for (const date of recentDates) {
		const counts = new Map<string, number>();
		daily.get(date)?.forEach((count, pluginId) => {
			const categoryId = classifications[pluginId]?.category;
			counts.set(categoryId, (counts.get(categoryId) ?? 0) + count);
		});

		dailyDownloadsByCategory.forEach((downloads, categoryId) => {
			downloads.push({ date, count: counts.get(categoryId) ?? 0 });
		});
	}

	// Process each plugin
	Object.entries(classifications)
		.filter(([pluginId]) => currentPluginIds.has(pluginId))
		.forEach(([pluginId, data]: [string, any]) => {
			const category = data.category;
			const latestDownloadCount = totals.get(pluginId) ?? 0;
			const dailyDownloadCount = daily.get(latestDate)?.get(pluginId) ?? 0;
			const birthdate = birthdates.get(pluginId);

			const categoryIndex = categoryData.findIndex((c) => c.id === category);
			if (categoryIndex !== -1) {
				// Update category totals
				categoryData[categoryIndex].totalDownloads += latestDownloadCount;
				categoryData[categoryIndex].pluginCount += 1;
				categoryData[categoryIndex].dailyDownloads += dailyDownloadCount;

				// Add plugin to category
				categoryData[categoryIndex].plugins.push({
					id: pluginId,
					name: data.name,
					downloads: latestDownloadCount,
					dailyDownloads: dailyDownloadCount,
					birthdate
				});
			}
		});

	// Add time series data to each category
	categoryData.forEach((category) => {
		const allDays = dailyDownloadsByCategory.get(category.id) || [];
		category.downloads.last60Days = allDays;
	});

	// Sort plugins within each category by downloads
	categoryData.forEach((category) => {
		category.plugins.sort((a, b) => b.downloads - a.downloads);
	});

	// Prepare output
	const outputData = {
		categories: categoryData,
		lastUpdated: new Date().toISOString()
	};

	// Write output
	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(outputData, null, 2));
}

processData().catch(console.error);
