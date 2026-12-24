import { test, expect } from '@playwright/test';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

// These tests run the data scripts on a small fixture. They need no browser or server.

const PROCESSING_DIR = path.resolve('src/lib/utils/observatory-data-processing/processing');
const TSX = path.resolve('node_modules/.bin/tsx');

type Totals = Record<string, number>;

/** The parts of the scripts' output that these tests read. */
interface Output {
	categories: {
		totalDownloads: number;
		dailyDownloads: number;
		downloads: { last60Days: { date: string; count: number }[] };
		plugins: OutputPlugin[];
	}[];
	plugins: OutputPlugin[];
}

interface OutputPlugin {
	id: string;
	dailyDownloads: number;
	data: { downloads: number }[];
}

/** Runs a processing script on the given lifetime totals per date and returns its output. */
function runScript(script: string, output: string, days: Record<string, Totals>): Output {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'observatory-'));
	const write = (file: string, data: unknown) => {
		fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
		fs.writeFileSync(path.join(root, file), JSON.stringify(data));
	};

	try {
		const ids = [...new Set(Object.values(days).flatMap((totals) => Object.keys(totals)))];
		const plugins = ids.map((id) => ({ id, name: id, author: 'a', description: 'd' }));
		const raw = 'src/lib/data/observatory-raw';

		for (const [date, totals] of Object.entries(days)) {
			const stats = Object.entries(totals).map(([id, downloads]) => [id, { downloads }]);
			write(`${raw}/obsidian-plugins-downloads/downloads-${date}.json`, Object.fromEntries(stats));
			write(`${raw}/obsidian-plugins-metadata/metadata-${date}.json`, plugins);
		}
		write('src/lib/data/observatory-derived/categories/categories.json', {
			categories: [{ id: 'cat', name: 'Cat', description: '' }]
		});
		write(
			'static/observatory/plugin-classifications.json',
			Object.fromEntries(ids.map((id) => [id, { name: id, category: 'cat', tags: [] }]))
		);

		execFileSync(TSX, [path.join(PROCESSING_DIR, script)], { cwd: root });
		return JSON.parse(fs.readFileSync(path.join(root, 'static/observatory', output), 'utf-8'));
	} finally {
		fs.rmSync(root, { recursive: true, force: true });
	}
}

const RETURNED = {
	'2026-01-01': { steady: 1000, returning: 200000 },
	'2026-01-02': { steady: 1010, returning: 200100 },
	'2026-01-03': { steady: 1020 },
	'2026-01-04': { steady: 1030 },
	'2026-01-05': { steady: 1040, returning: 200400 }
};

test.describe('Plugins that drop out of the stats file', () => {
	test('category metrics spread the growth over the gap', () => {
		const { categories } = runScript('process-categories-data.ts', 'category-metrics.json', RETURNED);
		const [category] = categories;

		expect(category.downloads.last60Days).toEqual([
			{ date: '2026-01-01', count: 0 },
			{ date: '2026-01-02', count: 110 },
			{ date: '2026-01-03', count: 110 },
			{ date: '2026-01-04', count: 110 },
			{ date: '2026-01-05', count: 110 }
		]);
		expect(category.dailyDownloads).toBe(110);
		expect(category.plugins.find((p) => p.id === 'returning')!.dailyDownloads).toBe(100);
	});

	test('category metrics keep the last total while a plugin is missing', () => {
		const { '2026-01-05': _, ...missing } = RETURNED;
		const { categories } = runScript('process-categories-data.ts', 'category-metrics.json', missing);

		expect(categories[0].totalDownloads).toBe(1030 + 200100);
		expect(categories[0].dailyDownloads).toBe(10);
	});

	test('a gap that began before the 60-day window is still recognised', () => {
		const days: Record<string, Totals> = { '2026-01-01': { steady: 1000, returning: 200000 } };
		for (let i = 1; i <= 80; i++) {
			const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().split('T')[0];
			days[date] = { steady: 1000 + i, ...(i === 80 ? { returning: 200800 } : {}) };
		}
		const { categories } = runScript('process-categories-data.ts', 'category-metrics.json', days);
		const counts = categories[0].downloads.last60Days.map((d) => d.count);

		expect(counts).toEqual(Array(60).fill(11));
	});

	test("a plugin's first total is not one day's downloads", () => {
		const { categories } = runScript('process-categories-data.ts', 'category-metrics.json', {
			'2026-01-01': { steady: 1000 },
			'2026-01-02': { steady: 1010, listed: 50000 }
		});

		expect(categories[0].dailyDownloads).toBe(10);
	});

	test('plugin directory averages the growth over the gap', () => {
		const { plugins } = runScript('process-plugin-directory-data.ts', 'plugin-directory.json', RETURNED);

		expect(plugins.find((p) => p.id === 'returning')!.dailyDownloads).toBe(100);
	});

	test('top plugins chart does not fall to zero', () => {
		const { plugins } = runScript('process-top-plugins-data.ts', 'top-plugins.json', RETURNED);
		const { data } = plugins.find((p) => p.id === 'returning')!;

		expect(data.map((d) => d.downloads)).toEqual([200000, 200100, 200200, 200300, 200400]);
	});
});
