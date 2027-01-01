import { test, expect } from '@playwright/test';
import {
	describePaste,
	findPlugins,
	followingHeadline,
	readPicks,
	readPluginList,
	readReleases,
	unpackFollowing,
	writePicks,
	type FollowedPlugin
} from '../src/lib/following';
import { KNOWN, OTHER, THIRD, mostDownloaded } from './listed';

const LIST = `/following#plugins=${KNOWN.id},${OTHER.id}`;
const plugin = (id: string, name: string, extra: Partial<FollowedPlugin> = {}): FollowedPlugin => ({
	id,
	name,
	author: '',
	week: 1,
	change: 0,
	...extra
});

test('The address keeps the list, whatever the ids contain', () => {
	const ids = ['dataview', 'a,b', 'ünï code'];
	expect(readPicks(writePicks(ids))).toEqual(ids);
	expect(readPicks('#plugins=a,,a,%')).toEqual(['a']);
	expect(readPicks('#main')).toEqual([]);
	expect(writePicks([])).toBe('');
});

test('A pasted list from Obsidian finds the plugins', () => {
	const plugins = [
		plugin('book-a', 'Book Reader', { latest: ['1.0.0', '2026-12-01'] }),
		plugin('book-b', 'Book Reader', { latest: ['3.1.0', '2026-12-01'] }),
		plugin('dataview', 'Dataview'),
		plugin('v2', 'Timer v2')
	];
	const debug = `SYSTEM INFO:
	Obsidian version: 1.16.0
	Plugins installed: 5
	Plugins enabled: 4
		1: Dataview v0.5.70
		2: Book Reader v3.1.0
		3: Timer v2 v1.0.0
		4: My Own Plugin v0.0.1

RECOMMENDATIONS:
	Community plugins: for bugs, please first try updating all your plugins to latest.`;
	expect(readPluginList(debug, plugins)).toEqual({
		found: ['dataview', 'book-b', 'v2'],
		missing: ['My Own Plugin']
	});
	expect(readPluginList('["dataview", "gone"]', plugins)).toEqual({
		found: ['dataview'],
		missing: ['gone']
	});
	// Restricted mode lists no plugins, and the other lines are not plugin names
	expect(readPluginList('SYSTEM INFO:\n\tObsidian version: 1.16.0\n', plugins)).toEqual({
		found: [],
		missing: []
	});
});

test('Only versions higher than every earlier one count as new', () => {
	const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
	const read = (versions: Array<[string, string]>, counts: Array<number | null> = [9, 1, 1, 1, 1]) =>
		readReleases({ versions, start: 0, counts }, dates, '2026-12-02');
	// An old version that newly shows up in the counts
	expect(read([['0.9.0', '2026-12-01'], ['0.2.11', '2026-12-04']])).toEqual({
		latest: undefined,
		releases: undefined
	});
	// Numbering that changed from years
	expect(read([['2025.1.16', '2026-12-01'], ['26.12.17', '2026-12-04']]).latest?.[0]).toBe('26.12.17');
	// A version found when counts resumed may be older than that day
	expect(read([['1.0', '2026-12-01'], ['1.1', '2026-12-04']], [9, 1, null, 1, 1]).releases).toBe(
		undefined
	);
});

test('A long pasted text gets a short answer', () => {
	const missing = Array.from({ length: 3000 }, () => 'word '.repeat(50));
	expect(describePaste(0, 0, missing).length).toBeLessThan(600);
	expect(describePaste(1, 0, ['zzz'])).toContain('zzz');
});

test('The headline counts the plugins with a new version this week', () => {
	const updated = plugin('a', 'A', { releases: [['1.1', '2026-12-20']] });
	const older = plugin('b', 'B', { releases: [['1.1', '2026-12-10']] });
	const headline = (...plugins: FollowedPlugin[]) => followingHeadline(plugins, '2026-12-22');
	expect(headline(updated, older)).toBe('1 of your 2 plugins got a new version this week');
	expect(headline(updated)).toBe('A got a new version this week');
	expect(headline(plugin('c', 'C', { lastListed: '2026-11-29' }))).toBe(
		"C is no longer in Obsidian's list"
	);
	expect(headline(older, older)).toBe('None of your 2 plugins got a new version this week');
});

test('Search puts an exact name first', () => {
	const plugins = [plugin('x', 'Tasks Extra'), plugin('t', 'Tasks'), plugin('m', 'My tasks')];
	expect(findPlugins(plugins, 'tasks', 3).map(({ id }) => id)).toEqual(['t', 'x', 'm']);
});

test('Every listed plugin can be followed', async ({ request }) => {
	const { plugins } = unpackFollowing(
		await (await request.get('/observatory/page-data/following.json')).json()
	);
	const directory = await (await request.get('/observatory/plugin-directory.json')).json();
	const ids = new Set(plugins.map(({ id }) => id));
	expect(directory.plugins.filter(({ id }: { id: string }) => !ids.has(id))).toEqual([]);
	expect(ids.size).toBe(plugins.length);
});

test('Without scripts the page explains itself and shows an example', async ({ request }) => {
	const html = await (await request.get('/following')).text();
	expect(html).toContain('Follow the plugins you use');
	expect(html).toContain(`href="/plugins/${mostDownloaded()}"`);
});

test('Someone can pick plugins, change the list and come back to it', async ({ page }) => {
	await page.goto('/following');
	await page.getByLabel('Find a plugin').fill(KNOWN.name);
	await page.getByRole('button', { name: new RegExp(`^${KNOWN.name} by .* Follow$`) }).click();
	await expect(page).toHaveURL(new RegExp(`#plugins=${KNOWN.id}$`));
	await expect(page.getByRole('heading', { level: 1 })).toContainText(KNOWN.name);

	await page.getByLabel('Or add everything').fill(`1: ${OTHER.name} v2.27.0\n2: ${KNOWN.name} v0.5.70\n3: Zzz Nobody v1`);
	await page.getByRole('button', { name: 'Add these plugins' }).click();
	await expect(page).toHaveURL(new RegExp(`#plugins=${KNOWN.id},${OTHER.id}$`));
	await expect(page.getByTestId('followed-plugin')).toHaveCount(2);

	await expect(page.getByRole('status')).toContainText('Zzz Nobody');

	await page.reload();
	await expect(page.getByTestId('followed-plugin')).toHaveCount(2);
	await expect(page.getByTestId('keep-list')).toContainText('Bookmark this page');
	await page.getByRole('button', { name: `Stop following ${KNOWN.name}` }).click();
	await expect(page).toHaveURL(new RegExp(`#plugins=${OTHER.id}$`));
	await expect(page.getByTestId('keep-list')).toContainText('bookmark this page again');
});

test('A first paste says what it could not find', async ({ page }) => {
	await page.goto('/following');
	await page.getByLabel('Or add everything').fill('make.md\nZzz Nobody');
	await page.getByRole('button', { name: 'Add these plugins' }).click();
	await expect(page.getByRole('status')).toContainText('Zzz Nobody');
	await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
});

test('The skip link keeps the list in the address', async ({ page }) => {
	await page.goto(LIST);
	await expect(page.getByTestId('followed-plugin')).toHaveCount(2);
	await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
	await expect(page).toHaveURL(new RegExp(`${LIST}$`));
	await expect(page.getByTestId('followed-plugin')).toHaveCount(2);
});

test('The list never leaves the browser', async ({ page }) => {
	const sent: string[] = [];
	page.on('request', (request) =>
		sent.push([request.url(), request.postData(), JSON.stringify(request.headers())].join(' '))
	);
	// Plausible ignores localhost and automated browsers unless told otherwise
	await page.addInitScript(() => {
		Object.assign(window, { __plausible: true });
	});
	await page.route('https://plausible.io/api/event', (route) => route.fulfill({ status: 202 }));
	await page.route('**/following', async (route) => {
		const response = await route.fetch();
		const body = await response.text();
		await route.fulfill({
			response,
			body: body.replace('plausible.init({', 'plausible.init({ captureOnLocalhost: true,')
		});
	});
	const counted = page.waitForRequest('https://plausible.io/api/event');
	await page.goto(LIST);
	await counted;
	await expect(page.getByTestId('followed-plugin')).toHaveCount(2);
	await page.getByLabel('Find a plugin').fill(THIRD.name);
	await page.getByRole('button', { name: new RegExp(`^${THIRD.name} by`) }).click();
	const rows = page.getByTestId('followed-plugin');
	await expect(rows).toHaveCount(3);
	for (const link of await rows.getByRole('link').all()) {
		await link.hover();
		await page.waitForTimeout(150);
	}
	// Clicks on release notes would name the plugin
	await page.route('https://github.com/**', (route) => route.abort());
	const github = page.waitForRequest('https://github.com/**');
	await rows.getByRole('link', { name: `Release notes for ${THIRD.name}` }).click();
	await github;
	await page.waitForTimeout(300);

	expect(sent.some((request) => request.includes('plausible.io/api/event'))).toBe(true);
	expect(sent.filter((request) => !request.startsWith('https://github.com/') && (request.includes('plugins=') || [KNOWN, OTHER, THIRD].some(({ id }) => request.toLowerCase().includes(id))))).toEqual([]);
});

test('The page fits a phone', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	for (const path of ['/following', LIST]) {
		await page.goto(path);
		await page.reload();
		await expect(page.getByTestId('followed-plugin').first()).toBeVisible();
		await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans" !important }' });
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			path
		).toBe(true);
	}
});
