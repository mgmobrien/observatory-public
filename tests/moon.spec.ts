import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { littleKnown } from '../src/lib/little-known';

// The moon is up in Los Angeles at both, nearly full and as a thin crescent
const FULL = '2026-12-25T07:30:00Z';
const CRESCENT = '2027-01-10T01:30:00Z';

async function open(browser: Browser, at: string, options: Parameters<Browser['newPage']>[0] = {}) {
	const page = await browser.newPage({
		colorScheme: 'dark',
		timezoneId: 'America/Los_Angeles',
		viewport: { width: 1600, height: 900 },
		...options
	});
	await page.addInitScript((start) => {
		const Real = Date;
		const late = start - Real.now();
		window.Date = class extends Real {
			constructor(...args: any[]) {
				super(...((args.length ? args : [Real.now() + late]) as [number]));
			}
			static now = () => Real.now() + late;
		} as DateConstructor;
	}, Date.parse(at));
	await page.goto('/privacy');
	return page;
}

const moon = (page: Page) => page.getByTestId('moon');

for (const [phase, at] of [
	['A nearly full moon', FULL],
	['A thin crescent', CRESCENT]
] as const) {
	test(`${phase} opens another little-known plugin on every click`, async ({ browser }) => {
		const page = await open(browser, at);
		await expect(moon(page)).toHaveAccessibleName('Open a good plugin that few people have found');
		const seen = new Set<string>();
		for (let click = 1; click <= 3; click++) {
			const before = page.url();
			await moon(page).click();
			await expect(page).not.toHaveURL(before);
			await expect(page).toHaveURL(/\/plugins\/[\w-]+$/);
			await expect(page.getByTestId('found')).toContainText(/^\s*\d+ people have starred it on GitHub/);
			seen.add(page.url());
		}
		expect(seen.size).toBe(3);
		await page.close();
	});
}

test('The reason shows only after a click on the moon', async ({ page }) => {
	await page.goto('/plugins/quadro');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quadro');
	await expect(page.getByTestId('found')).toHaveCount(0);
});

test('With reduced motion the moon stands still, and the click still works', async ({ browser }) => {
	const page = await open(browser, FULL, { reducedMotion: 'reduce' });
	const place = await moon(page).boundingBox();
	await moon(page).click();
	await expect(page).toHaveURL(/\/plugins\//);
	expect((await moon(page).boundingBox())!.x).toBeCloseTo(place!.x, 0);
	await page.close();
});

test('There is nothing to click without a moon', async ({ browser }) => {
	for (const options of [{ colorScheme: 'light' }, { viewport: { width: 390, height: 800 } }] as const) {
		const page = await open(browser, FULL, options);
		await expect(page.getByTestId('backdrop')).toHaveAttribute('data-ready', '');
		await page.waitForTimeout(1500);
		await expect(moon(page)).toHaveCount(0);
		await page.close();
	}
});

test('A plugin leaves the list once it is well known, archived or no longer kept up', () => {
	const today = Date.parse('2026-12-25');
	const others = Array.from({ length: 300 }, (_, i) => ({ id: `other-${i}`, downloads: 1000 + i * 100, stars: 20, updated: today }));
	const loved = { id: 'loved', downloads: 9000, stars: 200, updated: today };
	const kept = (change: object) => littleKnown([...others, { ...loved, ...change }], ['loved', 'gone'], today);
	expect(kept({})).toEqual([{ id: 'loved', stars: 200, usual: 20 }]);
	for (const change of [{ downloads: 25_000 }, { stars: 45 }, { archived: true }, { updated: today - 4e10 }, { stars: undefined }]) {
		expect(kept(change)).toEqual([]);
	}
});

test('The moon has plenty to choose from', () => {
	const list = JSON.parse(readFileSync('static/observatory/page-data/little-known.json', 'utf8'));
	expect(list.length).toBeGreaterThan(30);
});
