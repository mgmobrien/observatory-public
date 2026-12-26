import { expect, test } from '@playwright/test';

// The days of new plugins, new versions and departures, which can hold dozens of plugins each

for (const path of ['/new', '/updates', '/departed', '/makers']) {
	test(`${path} shows the start of each long list, and the rest on a click`, async ({ page, request }) => {
		const html = await (await request.get(path)).text();
		await page.goto(path, { waitUntil: 'networkidle' });
		const list = page.locator('.long-list', { has: page.locator('.rest') }).first();
		const entries = list.locator('li, tbody tr');
		const all = await entries.count();
		// The whole list is in the page for search engines and agents
		expect(html.match(/class="[^"]*\brest\b/g)?.length ?? 0).toBeGreaterThan(0);
		await expect(list.locator('.rest').first()).toBeHidden();

		const button = list.locator('xpath=..').getByRole('button', { name: `Show all ${all} ` }).first();
		await button.click();
		await expect(button).toBeHidden();
		await expect(list.locator('.rest').last()).toBeVisible();
		await expect(list.locator('.rest a').first()).toBeFocused();
	});
}

test('without scripts, a long list shows all of itself', async ({ browser, baseURL }) => {
	const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
	await page.goto('/new');
	await expect(page.locator('.long-list .rest').first()).toBeVisible();
	await expect(page.getByRole('button', { name: /^Show all \d+ plugins/ }).first()).toBeHidden();
	await page.context().close();
});
