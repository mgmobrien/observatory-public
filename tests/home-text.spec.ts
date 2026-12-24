import { test, expect } from '@playwright/test';

// Reads the HTML as sent, without running any scripts, as most AI assistants do
test('The home page names plugins, numbers and the data date in its HTML', async ({ request }) => {
	const html = await (await request.get('/')).text();
	const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');

	const plugin = await (await request.get('/observatory/plugins/dataview.json')).json();
	expect(html).toContain(`datetime="${plugin.dataDate}"`);
	expect(html).toContain('href="/plugins/dataview"');
	expect(text).toContain(plugin.downloads.total.toLocaleString('en-US'));

	expect(new Set(html.match(/href="\/plugins\/[^"]+"/g)).size).toBeGreaterThanOrEqual(10);
	const { categories } = await (await request.get('/observatory/category-metrics.json')).json();
	const filled = categories.filter((category: { pluginCount: number }) => category.pluginCount > 0);
	expect(filled.length).toBeGreaterThanOrEqual(15);
	for (const { id } of filled) expect(html).toContain(`href="/categories/${id}"`);
});
