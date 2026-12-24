import { test, expect, type APIRequestContext } from '@playwright/test';
import { buildPluginNames, nameSlug } from '../src/lib/plugin-names';

const locationOf = async (request: APIRequestContext, path: string) => {
	const response = await request.get(path, { maxRedirects: 0 });
	return `${response.status()} ${response.headers().location ?? ''}`.trim();
};

test.describe('Plugin names in addresses', () => {
	test('A name leads to its plugin, for any plugin', async ({ request }) => {
		for (const [name, id] of [
			['kanban', 'obsidian-kanban'],
			['advanced-tables', 'table-editor-obsidian'],
			['relay', 'system3-relay']
		]) {
			expect(await locationOf(request, `/plugins/${name}`)).toBe(`307 /plugins/${id}`);
			expect(await locationOf(request, `/plugins/${name}.md`)).toBe(`307 /plugins/${id}.md`);
			expect((await request.get(`/plugins/${name}`)).status()).toBe(200);
		}
	});

	test('Capitals, spaces and a query string are fine', async ({ request }) => {
		expect(await locationOf(request, '/plugins/Advanced%20Tables?ref=a')).toBe(
			'307 /plugins/table-editor-obsidian?ref=a'
		);
		expect(await locationOf(request, '/plugins/Dataview')).toBe('307 /plugins/dataview');
	});

	test('An id always wins, and unknown names are still missing', async ({ request }) => {
		expect(await locationOf(request, '/plugins/calendar')).toBe('200');
		for (const name of ['no-such-plugin', 'constructor', '__proto__', '%2F%2Fexample.com', '+']) {
			expect(await locationOf(request, `/plugins/${name}`), name).toBe('404');
			expect(await locationOf(request, `/plugins/${name}.md`), name).toBe('404');
		}
	});

	test('Shared names lead nowhere, and listed plugins come before departed ones', () => {
		const names = buildPluginNames(
			[
				{ id: 'one', name: 'Same' },
				{ id: 'two', name: 'same!' },
				{ id: 'three', name: 'Tracker' },
				{ id: 'four', name: 'Taken' },
				{ id: 'taken', name: 'Five' }
			],
			[
				{ id: 'old', name: 'Tracker' },
				{ id: 'gone', name: 'Same' }
			]
		);
		expect(names.same).toBeUndefined();
		expect(names.tracker).toBe('three');
		expect(names.taken).toBe('taken');
		expect(nameSlug('Tracker+')).toBe('tracker-plus');
	});

	test('Every name leads to a plugin that has a page', async ({ request }) => {
		const names: Record<string, string> = await (
			await request.get('/observatory/page-data/plugin-names.json')
		).json();
		const sitemap = await (await request.get('/sitemap.xml')).text();
		const pages = new Set([...sitemap.matchAll(/\/plugins\/([^<]+)<\/loc>/g)].map(([, id]) => id));
		expect(Object.keys(names).length).toBeGreaterThan(10_000);
		expect(Object.values(names).filter((id) => !pages.has(id))).toEqual([]);
	});
});
