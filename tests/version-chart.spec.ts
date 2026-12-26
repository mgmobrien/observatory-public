import { expect, test } from '@playwright/test';
import {
	bestDetail,
	cutLine,
	downloadsIn,
	drawsVersions,
	falls,
	prepareVersionLine,
	readTotals,
	weeklyRate
} from '../src/lib/version-line';
import { toDate, toDay } from '../src/lib/downloads/series';

const day = (n: number) => toDate(toDay('2026-01-01') + n);
const points = Array.from({ length: 31 }, (_, i) => ({ date: day(i), count: 100 + 10 * i }));

test.describe('which version was the newest', () => {
	test('uses the release date, or the day it was first seen', () => {
		const line = prepareVersionLine(
			points,
			[
				['1.0.0', day(0)],
				['1.1.0', day(10)],
				['1.2.0', day(20)]
			],
			// 1.2.0 has the date of a move, and 1.0.0 was out before the first count
			{ published: { '1.0.0': day(-40), '1.1.0': day(8), '1.2.0': day(29) }, early: [] }
		)!;
		expect(line.versions).toEqual([
			['1.0.0', -40],
			['1.1.0', 8],
			['1.2.0', 20, 1]
		]);
		expect(cutLine(line.versions, 'each', 30).map(({ name, from, to }) => [name, from, to])).toEqual([
			['1.0.0', 0, 8],
			['1.1.0', 8, 20],
			['1.2.0', 20, 30]
		]);
	});

	test('leaves out early versions, returning old ones and a stray high number', () => {
		const line = prepareVersionLine(
			points,
			[
				['1.0.0', day(0)],
				['9.9.9', day(2)],
				['1.1.0', day(4)],
				['1.2.0', day(6)],
				['0.9.0', day(7)],
				['1.3.0', day(8)],
				['2.0.0-beta', day(9)]
			],
			{ published: {}, early: ['2.0.0-beta'] }
		)!;
		expect(line.versions.map(([version]) => version)).toEqual(['1.0.0', '1.1.0', '1.2.0', '1.3.0']);
	});

	test('keeps only the last of several versions on one day', () => {
		const cut = cutLine([['1.0.0', 0], ['1.0.1', 5], ['1.0.2', 5], ['1.1.0', 9]], 'each', 30);
		expect(cut.map(({ name }) => name)).toEqual(['1.0.0', '1.0.2', '1.1.0']);
		const groups = cutLine([['1.0.0', 0], ['1.0.1', 5], ['1.0.2', 5], ['1.1.0', 9]], 'minor', 30);
		expect(groups.map(({ name, versions }) => [name, versions.length])).toEqual([['1.0', 3], ['1.1', 1]]);
	});

	test('groups many versions, unless one group would fill the chart', () => {
		const many = (minor: (i: number) => number) =>
			Array.from({ length: 40 }, (_, i): [string, number] => [`1.${minor(i)}.${i}`, i * 10]);
		expect(bestDetail(many((i) => Math.floor(i / 10)), 0, 400)).toBe('minor');
		expect(bestDetail(many((i) => (i < 5 ? 0 : 1)), 0, 400)).toBe('each');
		expect(bestDetail(many((i) => Math.floor(i / 10)), 300, 400)).toBe('each');
	});

	test('counts downloads around a missing day and a lowered total', () => {
		const line = prepareVersionLine(
			[
				{ date: day(0), count: 100 },
				{ date: day(2), count: 120 },
				{ date: day(3), count: 50 },
				{ date: day(4), count: 60 }
			],
			[['1.0.0', day(0)]]
		)!;
		const totals = readTotals(line);
		expect(totals).toEqual([100, 110, 120, 50, 60]);
		expect(downloadsIn({ from: 1, to: 4 }, totals, falls(totals))).toBe(20);
		expect(weeklyRate(points.map(({ count }) => count), new Set()).slice(6, 9)).toEqual([null, 70, 70]);
		expect(drawsVersions(line)).toBe(false);
	});
});

test.describe('the chart', () => {
	test('reads a version, zooms into a group and leads to its notes', async ({ page }) => {
		await page.goto('/plugins/realclaudian#versions');
		const section = page.locator('#versions');
		const chart = section.getByRole('img');
		await chart.scrollIntoViewIfNeeded();
		await expect(async () => {
			await section.getByRole('button', { name: 'See each version' }).click({ timeout: 1000 });
			await expect(section.getByRole('button', { name: 'Back to all versions' })).toBeVisible({ timeout: 1000 });
		}).toPass();
		const box = (await chart.boundingBox())!;
		await page.mouse.move(box.x + box.width / 2 - 9, box.y + 90);
		await page.mouse.move(box.x + box.width / 2, box.y + 100);
		await expect(chart).toContainText('downloads in that time');
		await page.mouse.click(box.x + box.width / 2, box.y + 100);
		await expect(page).toHaveURL(/\/plugins\/realclaudian\/changes#2\./);
	});

	test('says when the total is higher than the one Obsidian gives', async ({ page }) => {
		await page.goto('/plugins/system3-relay#versions');
		const section = page.locator('#versions');
		await expect(section).toContainText("so this total is higher than Obsidian's own");
		await expect(async () => {
			await section.getByRole('button', { name: 'Weekly' }).click({ timeout: 1000 });
			await expect(section).not.toContainText("Obsidian's own", { timeout: 1000 });
		}).toPass();
	});
});
