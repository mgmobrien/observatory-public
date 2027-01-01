import { test, expect } from '@playwright/test';
import { pickNote, type StoredDepartureNote } from '../src/lib/departed-plugins';
import { KNOWN } from './listed';

test.describe('Departed plugins', () => {
	test("A page gives Obsidian's reason in its own words", async ({ page }) => {
		const response = await page.goto('/plugins/sliding-panes-obsidian');
		expect(response?.status()).toBe(200);
		await expect(page.getByTestId('departure')).toContainText(
			'last in the list on January 3, 2024'
		);
		await expect(page.getByTestId('departure-reason')).toContainText('“Breaks app functionality”');
		await expect(page.locator('body')).not.toContainText('today (');
		await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
	});

	test('A page without a published reason says so', async ({ request }) => {
		const { plugins } = await (await request.get('/observatory/departed-plugins.json')).json();
		const [id] = Object.entries<{ reason?: string; note?: object }>(plugins).find(
			([, p]) => !p.reason && !p.note
		)!;
		const html = await (await request.get(`/plugins/${id}`)).text();
		expect(html).toContain("We haven't found a published reason");
		expect(html).not.toContain('departure-reason');
	});

	test('A plugin that left recently does not read as gone for good', async ({ request }) => {
		const { listDate, plugins } = await (
			await request.get('/observatory/departed-plugins.json')
		).json();
		const recent = Object.entries<{ reason?: string; note?: object; missingSince: string }>(
			plugins
		).find(
			([, p]) =>
				!p.reason && !p.note && Date.parse(listDate) - Date.parse(p.missingSince) < 7 * 86_400_000
		);
		test.skip(!recent, 'No plugin has left in the past week');
		const html = await (await request.get(`/plugins/${recent![0]}`)).text();
		expect(html).toContain("is currently missing from Obsidian's plugin list");
		expect(html).not.toContain('is no longer in');
	});

	test('Listed plugins show no departure', async ({ page }) => {
		await page.goto(`/plugins/${KNOWN.id}`);
		await expect(page.getByTestId('departure')).toHaveCount(0);
	});

	test('Every departed plugin is in the sitemap and on the list page', async ({ request }) => {
		const { plugins } = await (await request.get('/observatory/departed-plugins.json')).json();
		const ids = Object.keys(plugins);
		expect(ids.length).toBeGreaterThan(1000);
		const sitemap = await (await request.get('/sitemap.xml')).text();
		const list = await (await request.get('/departed')).text();
		expect(ids.filter((id) => !sitemap.includes(`/plugins/${id}</loc>`))).toEqual([]);
		expect(ids.filter((id) => !list.includes(`href="/plugins/${id}"`))).toEqual([]);
	});

	test('The site search finds a departed plugin', async ({ page }) => {
		await page.goto('/plugins');
		await page.getByRole('button', { name: 'Search or ask' }).click();
		await page.getByRole('dialog').getByLabel('Search or ask').fill('sliding panes');
		await page.getByText('Last listed January 3, 2024').click();
		await expect(page).toHaveURL(/\/plugins\/sliding-panes-obsidian$/);
	});

	test('Agents can find a departed plugin and see why it left', async ({ request }) => {
		const lookup = await (await request.get('/observatory/plugin-lookup/sl.json')).json();
		const entry = lookup.plugins.find((p: { id: string }) => p.id === 'sliding-panes-obsidian');
		expect(entry.lastListed).toBe('2024-01-03');

		const plugin = await (await request.get(`/observatory/plugins/${entry.id}.json`)).json();
		expect(plugin.departure.reason).toBe('Breaks app functionality');
		expect(plugin.rank).toBeNull();
		const markdown = await (await request.get(`/plugins/${entry.id}.md`)).text();
		expect(markdown).toContain("This plugin is no longer in Obsidian's plugin list");
	});

	test('A stats entry without a total leaves no broken number', async ({ request }) => {
		const { monthly } = await (await request.get('/observatory/plugins/books.json')).json();
		expect(monthly.length).toBeGreaterThan(0);
		expect(monthly.filter((m: { total: unknown }) => typeof m.total !== 'number')).toEqual([]);
		expect(await (await request.get('/plugins/hide-tags.md')).text()).not.toContain('NaN');
	});

	test('A plugin without a named author has a clean title', async ({ page }) => {
		await page.goto('/plugins/vault-link');
		await expect(page).toHaveTitle(/: Obsidian plugin \|/);
	});

	test('Listed plugins without a category still have pages', async ({ request }) => {
		const { plugins } = await (await request.get('/observatory/uncategorized-plugins.json')).json();
		const sitemap = await (await request.get('/sitemap.xml')).text();
		for (const id of Object.keys(plugins).slice(0, 20)) {
			expect((await request.get(`/plugins/${id}`)).status(), id).toBe(200);
			expect(sitemap).toContain(`/plugins/${id}</loc>`);
		}
	});

	test("A removal explained in the maker's repository is quoted with its source", async ({
		page,
		request
	}) => {
		await page.goto('/plugins/wechat-messenger');
		const reason = page.getByTestId('departure-reason');
		await expect(reason).toContainText(
			'Obsidian explained the removal on GitHub on August 11, 2026'
		);
		await expect(reason).toContainText('undisclosed network use');
		await expect(reason.getByRole('link')).toHaveAttribute(
			'href',
			'https://github.com/notesynchelper/obsidian-wechat-messenger/issues/1'
		);
		const markdown = await (await request.get('/plugins/wechat-messenger.md')).text();
		expect(markdown).toContain('undisclosed network use');
	});

	test('A warning is not presented as the reason', async ({ page }) => {
		await page.goto('/plugins/iron-vault');
		// The plugin may be listed again one day
		test.skip(!(await page.getByTestId('departure').count()), 'Iron Vault is listed again');
		await expect(page.getByTestId('departure')).toContainText('Obsidian had warned the maker');
		await expect(page.getByTestId('departure')).toContainText("We don't know whether that is why");
	});

	test('A note counts only for the absence it is about', () => {
		const note: StoredDepartureNote = {
			plugin: 'a',
			kind: 'warned',
			by: 'staff',
			date: '2026-08-27',
			quotes: ['Fix it'],
			url: 'https://github.com/a/a/issues/1'
		};
		const pick = (missingSince: string, notes = [note], firstListed = '2024-01-01') =>
			pickNote(notes, 'a', { firstListed, missingSince })?.kind;
		expect(pick('2026-11-30')).toBe('warned');
		// Listed again after the deadline, so it left for another reason
		expect(pick('2026-12-21')).toBeUndefined();
		// Gone before the warning, or a new plugin under an old id
		expect(pick('2026-08-01')).toBeUndefined();
		expect(pick('2026-11-30', [note], '2026-09-10')).toBeUndefined();
		// What Obsidian says it did counts more than a warning
		expect(pick('2026-09-10', [note, { ...note, kind: 'removed' }])).toBe('removed');
	});
});
