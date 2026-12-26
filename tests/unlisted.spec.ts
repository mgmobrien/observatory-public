import { expect, test } from '@playwright/test';
import { buildUnlisted, charted, countCategories, findUnlisted, unlistedMarkdown } from '../src/lib/unlisted';
import type { UnlistedRepo } from '../src/lib/makers';

const repo = (name: string, extra: Partial<UnlistedRepo> = {}): UnlistedRepo => ({
	name,
	description: `What ${name} does`,
	stars: 0,
	pushedAt: '2026-12-01T00:00:00Z',
	createdAt: '2026-01-01T00:00:00Z',
	language: 'TypeScript',
	archived: false,
	manifest: { id: name, name, version: '1.0.0', description: `What ${name} does` },
	releases: 1,
	latestRelease: '1.0.0',
	latestReleaseAt: '2026-12-01T00:00:00Z',
	readmeLength: 1000,
	mentionsBrat: false,
	beta: false,
	...extra
});
const data = buildUnlisted(
	[
		{ login: 'Ada', name: 'Ada', checkedAt: '2026-12-25T07:00:00Z', unlisted: [repo('small'), repo('unreleased', { stars: 50, latestRelease: null, latestReleaseAt: null, mentionsBrat: true })] },
		{ login: 'bob', name: 'Bob', checkedAt: '2026-12-20T07:00:00Z', unlisted: [repo('big', { stars: 20, beta: true, latestReleaseAt: '2025-01-01T00:00:00Z' })] }
	],
	{ makers: 2, of: 3 },
	(repo) =>
		({
			'ada/small': [{ id: 'tasks', name: 'Tasks' }],
			'bob/big': [
				{ id: 'media', name: 'Media' },
				{ id: 'tasks', name: 'Tasks' }
			]
		})[repo] ?? []
);

test('Plugins of all makers, most stars first', () => {
	expect(data.plugins.map(({ repo }) => repo)).toEqual(['Ada/unreleased', 'bob/big', 'Ada/small']);
	expect(data.checkedAt).toBe('2026-12-25');
	// The chart needs a release and a few stars
	expect(charted(data).map(({ name }) => name)).toEqual(['big']);
	expect(findUnlisted(data.plugins, { sort: 'newest' }).map(({ name }) => name)).toEqual(['small', 'big', 'unreleased']);
	expect(findUnlisted(data.plugins, { words: ['bob'] }).map(({ name }) => name)).toEqual(['big']);
});

test('A plugin counts in each of its categories', () => {
	expect(countCategories(data.plugins)).toEqual([
		{ id: 'tasks', name: 'Tasks', value: 2 },
		{ id: 'media', name: 'Media', value: 1 }
	]);
	expect(findUnlisted(data.plugins, { category: 'tasks' }).map(({ name }) => name)).toEqual(['big', 'small']);
	expect(unlistedMarkdown(data)).toContain('| Media, Tasks | What big does |');
});

test('Text by makers cannot break the Markdown table', () => {
	const [plugin] = data.plugins;
	const text = unlistedMarkdown({ ...data, plugins: [{ ...plugin, description: 'a | b\n[link](https://example.com)' }] });
	expect(text).toContain('a \\| b \\[link\\](https://example.com) |');
});

test('The page leads to every plugin on GitHub, and to its maker', async ({ page }) => {
	await page.goto('/unlisted', { waitUntil: 'networkidle' });
	const dot = page.locator('ul[aria-label^="Plugins outside the store by stars"] a').first();
	expect(await dot.getAttribute('href')).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+$/);
	const before = await page.locator('ul[aria-label^="Plugins outside the store by stars"] a').count();
	await page.getByRole('button', { name: /Described as a beta/ }).click();
	expect(await page.locator('ul[aria-label^="Plugins outside the store by stars"] a').count()).toBeLessThan(before);
	await dot.hover();
	await expect(page.getByText('Open it on GitHub')).toBeVisible();

	const cards = page.locator('#list li.link-card');
	await expect(cards).toHaveCount(60);
	await page.getByRole('link', { name: 'Latest release', exact: true }).click();
	await expect(page.locator('#list-title')).toContainText('latest releases');
	await page.getByRole('link', { name: /^Show all \d/ }).click();
	await expect.poll(() => cards.count()).toBeGreaterThan(60);

	await page.goto('/unlisted?q=nothing-is-called-this-xyzzy');
	await expect(page.locator('#list-title')).toContainText('0 plugins match');
	await page.goto('/unlisted');
	await cards.first().locator('a[href^="/makers/"]').click();
	await expect(page).toHaveURL(/\/makers\//);
});

test('Picking a category lists only its plugins, and searching stays in it', async ({ page }) => {
	await page.goto('/unlisted', { waitUntil: 'networkidle' });
	const tiles = page.locator('ul[aria-label="Plugins outside the store by category"] a');
	const [name, count] = (await tiles.first().getAttribute('aria-label'))!.split(/, (?=\d+ plugins?$)/);
	await tiles.first().click();
	await expect(page).toHaveURL(/\?category=[a-z-]+#list$/);
	await expect(page.locator('#list-title')).toContainText(name);
	const all = page.getByRole('link', { name: /^Show all \d/ });
	if (await all.count()) await all.click();
	await expect(page.locator('#list li.link-card')).toHaveCount(parseInt(count));
	await page.getByRole('searchbox', { name: /isn't in the store/ }).fill('a');
	await page.getByRole('button', { name: 'Find', exact: true }).click();
	await expect(page).toHaveURL(/category=.*q=a/);
	await expect(page.locator('#list-title')).toContainText(`“a” in ${name}`);
	await page.getByRole('link', { name: /^Back to all \d/ }).click();
	await expect(page).toHaveURL(/\/unlisted#list$/);
});

test('The page fits on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/unlisted', { waitUntil: 'networkidle' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
