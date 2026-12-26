import fs from 'fs';
import { test, expect } from '@playwright/test';
import { placeNames, type Size } from '../src/lib/downloads/place-names';
import { isBlocked } from '../src/lib/blocked-plugins';
import { readTwoByTwos } from '../src/lib/two-by-two';

const SIZE: Size = {
	width: 1000,
	height: 600,
	letter: 7,
	step: 19,
	described: true
};
const NO_QUARTERS: Array<[string, string]> = [];
const spot = (id: string, x: number, y: number) => ({ id, name: id, x, y });

test.describe('Two-by-twos', () => {
	for (const file of fs.readdirSync('src/lib/data/two-by-two')) {
		test(`${file} is complete`, () => {
			const data = JSON.parse(fs.readFileSync(`src/lib/data/two-by-two/${file}`, 'utf-8'));
			expect(`${data.subcategory ?? data.category}.json`).toBe(file);
			expect(data.x.rungs).toHaveLength(10);
			expect(data.y.rungs).toHaveLength(10);
			expect(data.corners).toHaveLength(4);
			expect(data.groups.length).toBeLessThanOrEqual(4);
			expect(Boolean(data.key), 'one color needs no key').toBe(data.groups.length > 1);
			expect(Boolean(data.among)).toBe(Boolean(data.subcategory));
			const ids = data.plugins.map(({ id }: { id: string }) => id);
			expect(new Set(ids).size).toBe(ids.length);
			for (const { id, x, y, group, stands, xWhy, yWhy } of data.plugins) {
				for (const score of [x, y]) {
					expect(Number.isInteger(score) && score >= 1 && score <= 10, id).toBe(true);
				}
				expect(isBlocked({ id }), `${id} is blocked`).toBe(false);
				expect(data.groups[group], id).toBeDefined();
				expect(stands, `${id} needs a sentence for its own page`).toMatch(/^[a-z].+\.$/);
				expect(xWhy && yWhy, `${id} needs the maker's words for both scores`).toBeTruthy();
			}
		});
	}

	test('a plugin that is no longer listed is left out, and the others come by downloads', () => {
		const ai = readTwoByTwos(
			(id) => (id === 'copilot' ? undefined : id),
			(id) => (id === 'nexus' ? 5 : null)
		).get('ai-assistance')!;
		expect(ai.plugins[0].id).toBe('nexus');
		expect(ai.plugins.some(({ id }) => id === 'copilot')).toBe(false);
	});

	test('plugins with the same scores stand side by side around the middle of their cell', () => {
		const { placed } = placeNames(
			[spot('a', 3, 3), spot('b', 3, 3), spot('c', 8, 8)],
			NO_QUARTERS,
			SIZE
		);
		expect(placed.get('a')).toMatchObject({ dx: -9.5, dy: 0 });
		expect(placed.get('b')).toMatchObject({ dx: 9.5, dy: 0 });
		expect(placed.get('c')).toMatchObject({ dx: 0, dy: 0, name: { shift: 0 } });
	});

	test('the name of a quarter moves away from the dots', () => {
		const quarters: Array<[string, string]> = [['Helpers', 'They help']];
		expect(placeNames([spot('a', 5, 5)], quarters, SIZE).corners).toEqual([8]);
		expect(placeNames([spot('a', 1, 10)], quarters, SIZE).corners[0]).toBeGreaterThan(200);
	});

	test('a name at the right edge moves to the left of its dot', () => {
		const { placed } = placeNames([spot('a long plugin name', 10, 7)], NO_QUARTERS, SIZE);
		expect(placed.get('a long plugin name')!.name).toMatchObject({ shift: 1, y: 0 });
	});
});

test('A category page opens plugins from its chart, hides a color, and shows the evidence', async ({
	page
}) => {
	await page.goto('/categories/ai-assistance', { waitUntil: 'networkidle' });
	const section = page.locator('#apart-ai-assistance');
	const dot = section.locator('.plot a[href="/plugins/copilot"]');
	await dot.hover();
	await expect(page.getByTestId('chart-tip')).toContainText('of 10');
	await section.getByRole('button', { name: 'An AI account, key or local model' }).click();
	await expect(dot).toHaveCount(0);
	await expect(section.locator('.plot a[href="/plugins/realclaudian"]')).toHaveCount(1);
	await section.getByText('How each plugin was scored').click();
	await expect(section.getByRole('heading', { name: 'Where your notes go' })).toBeVisible();
});

test('A scored plugin is marked on its own page, and others keep the scatter plot', async ({
	page
}) => {
	await page.goto('/plugins/realclaudian');
	await expect(page.locator('.two-by-two [aria-current=page]')).toHaveAttribute(
		'href',
		'/plugins/realclaudian'
	);
	await page.goto('/plugins/dataview');
	await expect(page.locator('.two-by-two')).toHaveCount(0);
	await expect(page.locator('.scatter [aria-current=page]')).toHaveCount(1);
});

test('The chart of a subcategory stands on its page, and a plugin leads to it', async ({ page }) => {
	await page.goto('/plugins/obsidian-pandoc', { waitUntil: 'networkidle' });
	const map = page.locator('section[aria-labelledby=map-title]');
	await map.getByRole('button', { name: 'About this chart' }).click();
	await map.getByRole('link', { name: 'See how each plugin was scored' }).click();
	await expect(page).toHaveURL('/categories/publishing-export/documents#apart-documents');
	await expect(page.locator('#apart-documents .plot')).toBeVisible();
	await page.goto('/categories/publishing-export');
	await expect(page.locator('.two-by-two')).toHaveCount(0);
});

test('Every page whose chart holds Relay says who makes it', async ({ page }) => {
	const disclosure = page
		.locator('section[aria-labelledby=map-title]')
		.getByText('Relay is made by System 3, which also makes this site.');
	for (const id of ['system3-relay', 'peerdraft']) {
		await page.goto(`/plugins/${id}`, { waitUntil: 'networkidle' });
		await page.locator('section[aria-labelledby=map-title]').getByRole('button', { name: 'About this chart' }).click();
		await expect(disclosure).toBeVisible();
	}
	await page.goto('/plugins/omnisearch');
	await expect(disclosure).toHaveCount(0);
});
