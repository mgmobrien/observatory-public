import fs from 'node:fs';
import { test, expect } from '@playwright/test';

const BUILT_AHEAD = [
	'index',
	'categories',
	'categories/ai-assistance',
	'data',
	'following',
	'guides',
	'leaders',
	'loadouts',
	'loadouts/vaults/research-vault',
	'privacy',
	'requests',
	'this-week',
	'updates'
];

test.describe('First visits', () => {
	test('Main pages are built ahead of time', () => {
		for (const page of BUILT_AHEAD) {
			const file = `.svelte-kit/output/prerendered/pages/${page}.html`;
			expect(fs.existsSync(file), file).toBe(true);
		}
	});

	test('Pages can be drawn without waiting for a style sheet', async ({ request }) => {
		for (const path of ['/', '/plugins', '/plugins/dataview']) {
			const html = await (await request.get(path)).text();
			const sheets = html.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? [];
			expect(sheets.filter((link) => !link.includes('disabled')), path).toEqual([]);
			expect(html, path).toContain('<style');
		}
	});

	test('The plugins page opens the same with and without choices spelled out', async ({ request }) => {
		const rows = async (query: string) =>
			[...(await (await request.get(`/plugins${query}`)).text()).matchAll(/href="\/plugins\/([^"/]+)"/g)].map(
				([, id]) => id
			);
		const opening = await rows('');
		expect(opening.length).toBeGreaterThan(49);
		expect(await rows('?utm_source=test')).toEqual(opening);
		expect(await rows('?page=1&sort=week&direction=desc')).toEqual(opening);
		expect(await rows('?page=2')).not.toEqual(opening);
	});

	test('A click on a link is answered while the next page loads', async ({ page }) => {
		await page.goto('/');
		await page.waitForLoadState('networkidle');
		let release = () => {};
		const held = new Promise<void>((resolve) => (release = resolve));
		await page.route('**/__data.json*', async (route) => {
			await held;
			await route.continue();
		});
		await page.getByRole('banner').getByRole('link', { name: 'Categories' }).first().click();
		await expect(page.getByTestId('loading-bar')).toBeVisible();
		release();
		await expect(page).toHaveURL(/\/categories$/);
		await expect(page.getByTestId('loading-bar')).toHaveCount(0);
	});
});
