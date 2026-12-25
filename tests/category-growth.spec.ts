import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import {
	buildCategoryGrowth,
	countedWeeks,
	growthSteps,
	pluginWeeks,
	ranks,
	shareChanges,
	type CategoryGrowth,
	type GrowthWeeks
} from '../src/lib/category-growth';
import { toDate, toDay } from '../src/lib/downloads/series';

const START = '2026-01-01';
const day = (i: number) => toDate(toDay(START) + i);
/** A count each day from `from` to `to`, rising by `perDay` */
const steady = (from: number, to: number, perDay: number) =>
	Array.from({ length: to - from + 1 }, (_, i) => ({ date: day(from + i), count: perDay * i }));
const dates = Array.from({ length: 57 }, (_, i) => day(i));

test('A plugin that left still counts, in the weeks it was there', () => {
	const weeks = pluginWeeks(steady(0, 28, 10), day(56), 8);
	expect(weeks).toEqual([70, 70, 70, 70, null, null, null, null]);
	// One that left in the middle of a week lines up with the same weeks
	expect(pluginWeeks(steady(0, 26, 10), day(56), 8).slice(0, 3)).toEqual([70, 70, 70]);
});

test('Each plugin counts once, and a stretch without counts is unknown', () => {
	const { growth, weeks } = buildCategoryGrowth(
		dates,
		[
			{ id: 'a', name: 'A' },
			{ id: 'b', name: 'B' },
			{ id: 'empty', name: 'Empty' }
		],
		[
			{ id: 'one', name: 'One', category: 'a', points: steady(0, 56, 30), listed: true },
			{ id: 'gone', name: 'Gone', category: 'b', points: steady(0, 28, 90), listed: false },
			{ id: 'two', name: 'Two', category: 'b', points: steady(0, 56, 10), listed: true }
		]
	);
	expect(weeks.a).toEqual(new Array(8).fill(210));
	expect(weeks.b).toEqual([700, 700, 700, 700, 70, 70, 70, 70]);
	expect(growth.categories.map(({ id }) => id)).toEqual(['a', 'b']);
	expect(growth.categories[1].leaders).toEqual([{ id: 'two', name: 'Two', share: 1 }]);
	expect(growth.changes[0]).toMatchObject({ id: 'a', to: 0.75 });

	// Counts came back on day 31, so the week of days 29 to 35 has four
	const missing = dates.filter((_, i) => i < 10 || i > 30);
	expect(countedWeeks(missing)).toEqual([true, false, false, false, true, true, true, true]);
});

test('Ranks leave out a category without downloads', () => {
	const steps = { dates: [day(0)], size: 1, values: { a: [5], b: [9], c: [0] } };
	expect(ranks(steps)).toEqual({ a: [2], b: [1], c: [null] });
});

test('The shares on the page add up, and no week is lost', () => {
	const read = (file: string) =>
		JSON.parse(fs.readFileSync(`static/observatory/page-data/${file}.json`, 'utf-8'));
	const { growth }: { growth: CategoryGrowth } = read('categories');
	const weeks: GrowthWeeks = read('periods/category-growth');
	expect(growthSteps(weeks, growth.end, 'all')).toEqual(growth.opening);
	for (const range of ['half', 'year', '3-years', 'all'] as const) {
		const changes = shareChanges(growthSteps(weeks, growth.end, range));
		expect(changes.reduce((sum, { to }) => sum + to, 0)).toBeCloseTo(1);
		expect(changes.reduce((sum, { from }) => sum + from, 0)).toBeCloseTo(1);
	}
});

test('Views, periods, pointing and colors', async ({ page }) => {
	await page.goto('/categories/chart/growth?view=rank&period=year', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby="growth-title"]');
	const pressed = (name: string) =>
		expect(section.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
	await pressed('Rank');
	await pressed('Year');
	await expect(section.getByTestId('growth-finding')).toContainText('In the last twelve months');

	await section.getByRole('button', { name: 'Share', exact: true }).click();
	const chart = section.getByRole('img');
	await chart.scrollIntoViewIfNeeded();
	const box = (await chart.boundingBox())!;
	await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.97);
	await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * 0.97);
	await expect(section.getByTestId('chart-values')).toContainText('Week to');
	await expect(section.locator('[data-pointed]')).toHaveCount(1);

	await section.getByRole('combobox').selectOption({ label: 'Collaboration & Teamwork' });
	await expect(section.getByTestId('chart-key')).toContainText('Collaboration & Teamwork');
	await expect(section.getByTestId('growth-detail')).toContainText('Collaboration & Teamwork');
});

test('A period that does not load keeps the chart and says so', async ({ page }) => {
	await page.route('**/periods/category-growth.json', (route) => route.abort());
	await page.goto('/categories', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby="growth-title"]');
	await section.getByRole('button', { name: 'Year', exact: true }).click();
	await expect(section.getByRole('alert')).toBeVisible();
	await expect(section.getByRole('button', { name: 'All time', exact: true })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
});
