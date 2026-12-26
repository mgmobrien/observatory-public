import { expect, test } from '@playwright/test';
import {
	boomHeadline,
	prepareBoom,
	suspectMonths,
	yearlyGrowth,
	type BoomFile
} from '../src/lib/plugin-boom';

test('A count that more than doubles in a month is left out, unless it was small', () => {
	expect(suspectMonths([335, 1324, 412, 981, 2470])).toEqual([1, 3, 4]);
	expect(suspectMonths([17, 40, 90])).toEqual([]);
	expect(suspectMonths([207, 254, 404, 605])).toEqual([]);
	expect(suspectMonths([300, null, 900])).toEqual([]);
});

test('Growth compares three months with the same three a year earlier', () => {
	const year = [10, 10, 10, ...Array(9).fill(50), 20, 30, 40];
	expect(yearlyGrowth(year)).toBe(3);
	expect(yearlyGrowth([...year.slice(0, -1), null])).toBeNull();
	expect(yearlyGrowth(year.slice(1))).toBeNull();
});

test('The headline gives no number when there is no fair comparison', () => {
	expect(boomHeadline(8.42)).toBe('8.4 times as many new Obsidian plugin projects as a year ago');
	expect(boomHeadline(yearlyGrowth([...Array(14).fill(10), null]))).not.toMatch(/\d/);
});

test('Months without a number stay unknown, and shares are of all changes', () => {
	const months = { '2026-01': 10, '2026-02': 20 };
	const file: BoomFile = {
		collected: '2026-03-01',
		projects: Object.fromEntries(
			['obsidian', 'chrome', 'wordpress', 'vscode', 'raycast', 'neovim'].map((id) => [id, months])
		),
		commits: {
			all: { '2026-01': 100, '2026-02': 200 },
			claude: { '2026-01': 10, '2026-02': 50 },
			cursor: { '2026-02': 6 },
			copilot: { '2026-02': 4 },
			codex: { '2026-02': 0 }
		},
		kit: { obsidian: { '2026-02': 5 } }
	};
	const boom = prepareBoom(file, ['2026-01-05', '2026-02-01', '2026-02-28', '2020-10-30']);
	expect(boom.credited).toEqual([null, 0.3]);
	expect(boom.creditedBefore).toBeNull();
	expect(boom.kit).toEqual([null, 5]);
	expect(boom.listed).toEqual([1, 2]);
});

test('The boom page shows its numbers when someone points at a chart', async ({ page }) => {
	await page.goto('/boom', { waitUntil: 'networkidle' });
	await expect(page.locator('h1')).toContainText(
		/\d+(\.\d)? times as many new Obsidian plugin projects/
	);
	const chart = page.getByRole('img', { name: /^New projects for/ });
	// Charts ignore a mouse that has not moved, which is what the first event of a page looks like
	await page.mouse.move(1, 1);
	await chart.hover();
	await expect(chart).toContainText(/[A-Z][a-z]+ 202\d/);
	await expect(chart).toContainText('Chrome');
	const chrome = page.getByRole('button', { name: /^Chrome/ });
	await chrome.click();
	await chart.hover();
	await expect(chart).toContainText('Neovim');
	await expect(chart).not.toContainText('Chrome');
	await chrome.click();
	await page.getByRole('button', { name: 'Projects a month' }).click();
	await expect(page.getByText('New public GitHub projects each month')).toBeVisible();
});
