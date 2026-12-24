import { test, expect } from '@playwright/test';
import list from '../src/lib/data/blocked-plugins.json' with { type: 'json' };

const NAME = 'Team Relay Sync';
const PAGE = '/plugins/team-relay-sync';

test.describe('Plugins we leave out', () => {
	test('The page has the facts and nothing that promotes the plugin', async ({ page }) => {
		const response = await page.goto(PAGE);
		expect(response?.status()).toBe(200);
		const main = page.locator('main');
		await expect(main).toContainText(/We (leave this plugin out|don't list this plugin)/);
		await expect(main.locator('svg.chart, canvas')).toHaveCount(0);
		expect(await page.content()).not.toContain('obsidian://');
	});

	test('The notice says why and links to the original', async ({ page }) => {
		const notice = (list.plugins['team-relay-sync'] as { notice?: { original: { id: string } } })
			.notice;
		test.skip(!notice, 'No notice yet');
		await page.goto(PAGE);
		await expect(page.getByTestId('notice')).toContainText('uncredited clone of');
		await expect(
			page.getByTestId('notice').locator(`a[href="/plugins/${notice!.original.id}"]`)
		).toBeVisible();
		const markdown = await (await page.request.get(`${PAGE}.md`)).text();
		expect(markdown).toContain('uncredited clone of');
		const file = await page.request.get('/observatory/plugins/team-relay-sync.json');
		expect((await file.json()).notice.original).toBe(notice!.original.id);
	});

	test('Earlier listings lead to the same page', async ({ page }) => {
		for (const id of ['team-relay', 'evc-team-relay']) {
			await page.goto(`/plugins/${id}`);
			expect(new URL(page.url()).pathname).toBe(PAGE);
		}
	});

	test('Lists leave it out', async ({ request }) => {
		for (const path of [
			'/plugins',
			'/plugins?q=team+relay',
			'/categories/collaboration-teamwork',
			'/makers/entire-vc',
			'/departed',
			'/new'
		]) {
			const response = await request.get(path);
			expect(response.status(), path).toBe(200);
			const html = await response.text();
			expect(html, path).not.toContain(NAME);
			expect(html, path).not.toContain('EVC Team Relay');
		}
	});

	test('Search finds it only by its name', async ({ request }) => {
		const search = async (query: string) =>
			(await (await request.post('/api/search', { data: { query } })).json()).blocked;
		expect(await search(NAME)).toHaveLength(1);
		expect(await search('relay')).toEqual([]);
	});
});
