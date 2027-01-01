import { expect, test, type Page } from '@playwright/test';
import { KNOWN } from './listed';

// The drawings of embedded charts are made on the server and copy what the pages draw in the
// browser, so a change to one has to reach the other. See "Charts on other people's sites" in
// docs/sharing.md.

type Key = Record<string, number[]>;

/** Every name in a chart's key with its color, as red, green, blue and opacity */
const readKey = (page: Page, chart: string | null): Promise<Key> =>
	page.evaluate((chart) => {
		const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
		const rgb = (color: string, opacity: string) => {
			canvas.clearRect(0, 0, 1, 1);
			canvas.globalAlpha = Number(opacity || 1);
			canvas.fillStyle = color;
			canvas.fillRect(0, 0, 1, 1);
			return [...canvas.getImageData(0, 0, 1, 1).data];
		};
		if (!chart) {
			const drawing = [...document.querySelectorAll('svg')].find((svg) => svg.getBoundingClientRect().width > 200)!;
			return Object.fromEntries(
				[...drawing.querySelectorAll('text')].flatMap((words) => {
					const sample = words.previousElementSibling;
					if (!sample || !/^(rect|circle)$/.test(sample.tagName) || sample.getBoundingClientRect().width > 40) return [];
					const { fill, fillOpacity } = getComputedStyle(sample);
					return [[words.textContent!.trim(), rgb(fill, fillOpacity)]];
				})
			);
		}
		const samples = '[data-testid="chart-key"] li span[aria-hidden="true"]:not(:has(*))';
		let around: Element = document.querySelector(`[data-share="${chart}"]`)!;
		while (!around.querySelector(samples)) around = around.parentElement!;
		const key = around.querySelector(samples)!.closest('[data-testid="chart-key"]')!;
		return Object.fromEntries(
			[...key.querySelectorAll('li')].map((item) => {
				const { backgroundColor, opacity } = getComputedStyle(item.querySelector('span[aria-hidden="true"]')!);
				return [item.textContent!.trim(), rgb(backgroundColor, opacity)];
			})
		);
	}, chart);

const CHARTS = [
	['/', 'explorer'],
	['/', 'use'],
	['/leaders', 'trends'],
	['/categories', 'growth'],
	['/new', 'newcomers'],
	['/boom', 'queue'],
	['/boom', 'projects'],
	['/this-week/chart/newest', 'newest'],
	['/plugins/dataview', 'downloads'],
	[`/plugins/${KNOWN.id}`, 'map'],
	['/makers/zsviczian', 'timeline'],
	['/categories/ai-assistance', 'trends'],
	['/categories/ai-assistance/ai-chat', 'bands']
];
for (const theme of ['dark', 'light'] as const) {
	for (const [path, chart] of CHARTS) {
		test(`An untouched embed of ${path} ${chart} has the names and colors of the page in ${theme} mode`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
			await page.goto(path);
			const share = page.locator(`[data-share="${chart}"]:visible`).first();
			await share.scrollIntoViewIfNeeded();
			const onPage = await readKey(page, chart);
			expect(Object.keys(onPage).length).toBeGreaterThan(0);

			await share.getByRole('button', { name: 'Share or embed' }).click();
			await page.getByRole('button', { name: 'Embed on your site or in your notes' }).click();
			const address = await page.getByTitle('Preview of the chart').getAttribute('src');
			await page.setViewportSize({ width: 1000, height: 625 });
			await page.goto(address!);
			const embedded = await readKey(page, null);
			for (const [name, color] of Object.entries(onPage)) {
				expect(Object.keys(embedded)).toContain(name);
				const apart = color.map((part, i) => Math.abs(part - embedded[name][i]));
				expect(Math.max(...apart), `${name}: ${color} on the page, ${embedded[name]} in the embed`).toBeLessThanOrEqual(4);
			}
		});
	}
}
