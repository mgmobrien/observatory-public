import { test, expect } from '@playwright/test';
import { mostDownloaded } from './listed';

// Reads the HTML as sent, without running any scripts, as most AI assistants do
test('The home page names plugins, numbers and the data date in its HTML', async ({ request }) => {
	const html = await (await request.get('/')).text();
	const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');

	const id = mostDownloaded();
	const plugin = await (await request.get(`/observatory/plugins/${id}.json`)).json();
	expect(html).toContain(`datetime="${plugin.dataDate}"`);
	expect(html).toContain(`href="/plugins/${id}"`);

	// The list of all time counts plugins that left Obsidian's list too
	const departed = await (await request.get('/observatory/departed-plugins.json')).json();
	const directory = await (await request.get('/observatory/plugin-directory.json')).json();
	const ever = [
		...directory.plugins,
		...Object.values(departed.plugins as Record<string, { name: string; totalDownloads: number }>).map(
			({ name, totalDownloads }) => ({ name, downloads: totalDownloads })
		)
	].sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0));
	const list = text.slice(text.indexOf('the most downloaded plugins are')).replace(/\s+/g, ' ');
	for (const { name, downloads } of ever.slice(0, 5)) {
		expect(list).toContain(`${name} (${downloads.toLocaleString('en-US')})`);
	}

	expect(new Set(html.match(/href="\/plugins\/[^"]+"/g)).size).toBeGreaterThanOrEqual(10);
	const { categories } = await (await request.get('/observatory/category-metrics.json')).json();
	const filled = categories.filter((category: { pluginCount: number }) => category.pluginCount > 0);
	expect(filled.length).toBeGreaterThanOrEqual(15);
	for (const { id } of filled) expect(html).toContain(`href="/categories/${id}"`);
});
