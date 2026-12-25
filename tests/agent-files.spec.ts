import { test, expect } from '@playwright/test';

test.describe('Files for agents', () => {
	test('One plugin can be found and read from small files alone', async ({ request }) => {
		const llms = await request.get('/llms.txt');
		expect(llms.status()).toBe(200);
		expect(await llms.text()).toContain('/observatory/plugin-lookup/');

		const lookup = await request.get('/observatory/plugin-lookup/ex.json');
		expect((await lookup.body()).length).toBeLessThan(50_000);
		const match = (await lookup.json()).plugins.find(
			(p: { name: string }) => p.name === 'Excalidraw'
		);
		expect(match.id).toBe('obsidian-excalidraw-plugin');

		const response = await request.get(`/observatory/plugins/${match.id}.json`);
		expect((await response.body()).length).toBeLessThan(10_000);
		const plugin = await response.json();
		expect(plugin.downloads.total).toBe(match.downloads);
		expect(plugin.daily).toHaveLength(30);
		expect(plugin.daily.at(-1).date).toBe(plugin.dataDate);
	});

	test('Plugin Markdown is served, and unknown plugins return 404', async ({ request }) => {
		const response = await request.get('/plugins/dataview.md');
		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('text/markdown');
		expect(await response.text()).toContain('# Dataview');

		expect((await request.get('/plugins/no-such-plugin.md')).status()).toBe(404);
	});

	test('Every file linked from the data page exists', async ({ page, request }) => {
		await page.goto('/data');
		const paths = await page
			.locator('main a[href^="/"]')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
		expect(paths.length).toBeGreaterThan(8);
		for (const path of paths) {
			expect((await request.get(path)).status(), path).toBe(200);
		}
	});

	test('Agents read how to tell us what is missing, also when they find nothing', async ({
		request
	}) => {
		for (const path of [
			'/llms.txt',
			'/requests',
			'/data',
			'/plugins/dataview.md',
			'/plugins/realclaudian/changes.md',
			'/categories/task-management/kanban.md',
			'/makers/blacksmithgu.md'
		]) {
			expect(await (await request.get(path)).text(), path).toContain('/api/requests');
		}
		expect(await (await request.get('/no-such-page')).text()).toContain('/requests#agents');
	});

	test('An address for programs that leads nowhere gives a short error, not a web page', async ({
		request
	}) => {
		for (const [path, type] of [
			['/plugins/no-such-plugin.md', 'text/markdown'],
			['/no-such-file.md', 'text/markdown'],
			['/observatory/plugins/no-such-plugin.json', 'application/json'],
			['/api/no-such-thing', 'application/json']
		]) {
			for (const accept of ['*/*', 'text/html', 'text/markdown, */*']) {
				const response = await request.get(path, { headers: { accept } });
				expect(response.status(), path).toBe(404);
				expect(response.headers()['content-type'], path).toContain(type);
				const text = await response.text();
				expect(text.length, path).toBeLessThan(1500);
				expect(text, path).toContain('/api/requests');
			}
		}
		// Which plugin was missing is still said
		const missing = await request.get('/plugins/no-such-plugin.md');
		expect(await missing.text()).toContain('Plugin not found: no-such-plugin');
	});

	test('The OpenAPI file describes addresses that work and fields that exist', async ({ request }) => {
		const api = await (await request.get('/openapi.json')).json();
		// The second has a notice
		for (const id of ['dataview', 'evc-team-relay']) {
			const plugin = await (await request.get(`/observatory/plugins/${id}.json`)).json();
			expect(Object.keys(api.components.schemas.Plugin.properties)).toEqual(
				expect.arrayContaining(Object.keys(plugin))
			);
		}
		for (const [path, { get }] of Object.entries<any>(api.paths)) {
			if (!get) continue;
			const address = (get.parameters ?? []).reduce(
				(all: string, { name, example }: { name: string; example: string }) =>
					all.replace(`{${name}}`, example),
				path
			);
			const response = await request.get(address);
			expect(response.status(), address).toBe(200);
			const [type] = Object.keys(get.responses['200'].content);
			expect(response.headers()['content-type'], address).toContain(type);
		}
	});

	test('The data page describes the data for Google Dataset Search', async ({ page, request }) => {
		await page.goto('/data');
		const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
		const dataset = schemas.map((s) => JSON.parse(s)).find((s) => s['@type'] === 'Dataset');
		// Google asks for 50 to 5,000 characters
		expect(dataset.description.length).toBeGreaterThan(50);
		const all = dataset.distribution.map((d: { contentUrl: string }) => d.contentUrl);
		expect(all.filter((url: string) => url.includes('/plugin-history/'))).toHaveLength(21);
		for (const { contentUrl } of dataset.distribution) {
			const { pathname } = new URL(contentUrl);
			expect((await request.head(pathname)).status(), pathname).toBe(200);
		}
	});
});
