import { test, expect } from '@playwright/test';
import { categoryPath, namedCategories } from '../src/lib/directory-page';
import { KNOWN } from './listed';

test.describe('Page data', () => {
	test('Pages load from small files', async ({ request }) => {
		for (const [path, limit] of [
			['dates', 100_000],
			['plugins/dataview', 50_000],
			['categories', 50_000],
			['categories/text-editing', 300_000]
		] as const) {
			const response = await request.get(`/observatory/page-data/${path}.json`);
			expect(response.status(), path).toBe(200);
			expect((await response.body()).length, path).toBeLessThan(limit);
		}
	});

	test('Plugin page data matches the full data files', async ({ request }) => {
		const read = async (path: string) => (await request.get(`/observatory/${path}.json`)).json();
		const plugin = await read(`page-data/plugins/${KNOWN.id}`);
		const history = await read(`plugin-history/${plugin.metadata.category}`);
		expect(plugin.history).toEqual(history.plugins[KNOWN.id]);
		expect(await read('page-data/dates')).toEqual(history.dates);
	});

	test('Plugin pages say how other plugins changed this week', async ({ request }) => {
		const read = async (path: string) => (await request.get(`/observatory/${path}.json`)).json();
		const { next } = await read('page-data/plugins/dataview');
		expect(next.similar.some(({ change }: { change: number | null }) => change !== null)).toBe(true);
	});

	test('The categories page lists every category that has plugins, also past twenty', async ({ request }) => {
		const read = async (path: string) => (await request.get(`/observatory/${path}.json`)).json();
		const { plugins } = await read('plugin-directory');
		const page = await (await request.get('/categories')).text();
		const filled = new Set(plugins.map(({ category }: { category: string }) => category));
		// New plugins can wait a night for their category, and those have no page together
		filled.delete('uncategorized');
		for (const id of filled) {
			expect(page).toContain(`href="/categories/${id}"`);
		}
	});

	test('A plugin that waits for its category links to none', async ({ request }) => {
		const names = new Map([['b', 'Backup'], ['a', 'AI']]);
		expect(namedCategories(['b', 'uncategorized', 'a', 'b'], names)).toEqual([
			{ id: 'a', name: 'AI' },
			{ id: 'b', name: 'Backup' }
		]);
		expect(categoryPath({ category: 'uncategorized', categoryName: '' })).toBeNull();
		expect(categoryPath({ category: 'b', categoryName: 'Backup' })).toBe('/categories/b');

		const { plugins } = await (await request.get('/observatory/plugin-directory.json')).json();
		const waiting = plugins.find(({ category }: { category: string }) => category === 'uncategorized');
		for (const path of ['/plugins', ...(waiting ? [`/plugins?search=${waiting.id}`] : [])]) {
			expect(await (await request.get(path)).text(), path).not.toContain('/categories/uncategorized');
		}
	});

	test('Category pages list every plugin placed in them', async ({ request }) => {
		const read = async (path: string) => (await request.get(`/observatory/${path}.json`)).json();
		const { plugins } = await read('plugin-directory');
		const listed = plugins.filter((plugin: { category: string; alsoIn?: string[] }) =>
			[plugin.category, ...(plugin.alsoIn ?? [])].includes('collaboration-teamwork')
		);
		const { category } = await read('page-data/categories/collaboration-teamwork');
		expect(category.pluginCount).toBe(listed.length);
		// It counts in every category that lists it, not only in its main one
		const { categories } = await read('page-data/categories');
		const card = categories.find(({ id }: { id: string }) => id === 'collaboration-teamwork');
		expect(card.pluginCount).toBe(listed.length);
		const fullList = await (await request.get('/categories/collaboration-teamwork/all')).text();
		for (const { id } of listed) expect(fullList).toContain(`href="/plugins/${id}"`);

		for (const plugin of listed.filter(({ alsoIn }: { alsoIn?: string[] }) => alsoIn?.length)) {
			expect(plugin.alsoIn.length, plugin.id).toBeLessThan(3);
			const path = `/categories/collaboration-teamwork/downloads/${plugin.id}.json`;
			expect((await request.get(path)).status(), path).toBe(200);
		}
	});

	test('Unknown plugins and categories return 404', async ({ request }) => {
		for (const path of [
			'/plugins/no-such-plugin',
			'/categories/no-such-category',
			'/og/plugin/no-such-plugin.png',
			'/categories/media-files/plugins.json/no',
			'/categories/media-files/downloads/dataview.json'
		]) {
			expect((await request.get(path)).status(), path).toBe(404);
		}
	});

	test('Directory search and sort do not affect later requests', async ({ request }) => {
		const first = async (query: string) =>
			(await (await request.get(`/plugins${query}`)).text()).match(/<a[^>]+href="\/plugins\/([^"/]+)"/)?.[1];
		const before = await first('');
		await first('?sort=name&direction=asc');
		expect(await first('')).toBe(before);
	});

	test('Good pages are cached longer than errors', async ({ request }) => {
		const maxAge = async (path: string) =>
			Number((await request.get(path)).headers()['cache-control'].match(/s-maxage=(\d+)/)?.[1]);
		expect(await maxAge('/plugins/dataview')).toBe(86400);
		expect(await maxAge('/plugins/no-such-plugin')).toBe(60);
	});
});
