import { test, expect } from '@playwright/test';
import { compareArrivals, storyOfTheDay, type Story } from '../src/lib/components/observatory/WeekOpening/stories';
import { newReleases } from '../src/lib/utils/plugin-history';
import type { ThisWeek } from '../src/lib/this-week';
import { summarizeWeek } from '../src/lib/utils/observatory-data-processing/processing/summarize-week';

test('The home page opens with a way to find a plugin and what changed, without scripts', async ({
	request
}) => {
	const week: ThisWeek = await (await request.get('/observatory/this-week.json')).json();
	const home = await (await request.get('/observatory/page-data/home.json')).json();
	const html = await (await request.get('/')).text();

	expect(html.match(/<h1[\s\S]*?<\/h1>/)![0]).toContain('Which Obsidian plugins are people downloading?');
	expect(html).toMatch(/<form action="\/plugins"[\s\S]*?name="search"/);
	expect(html).toContain(`datetime="${week.end}"`);
	expect(html).toContain(week.weeks.at(-1)!.added!.toLocaleString('en-US'));

	const lists: Array<Array<{ id: string }>> = [home.updates.plugins, home.arrivals, home.allTime];
	expect(lists.flat().length).toBeGreaterThan(10);
	for (const { id } of lists.flat()) {
		expect(html).toContain(`href="/plugins/${id}`);
		expect((await request.get(`/plugins/${id}`)).status(), id).toBe(200);
	}
	const updates = await (await request.get('/updates')).text();
	for (const { id } of home.updates.plugins) expect(updates).toContain(`href="/plugins/${id}"`);
});

test('New plugins are compared with recent weeks, not with last year', () => {
	const compare = (...added: Array<number | null>) =>
		compareArrivals({ weeks: added.map((added) => ({ end: '', added })) });
	expect(compare(6, 352, 356, 384, 398, 367)).toBe(
		', down from an average of 373 a week in the four weeks before'
	);
	expect(compare(1, 1, 1, 1, 5)).toBe(', up from an average of 1 a week in the four weeks before');
	expect(compare(4, 4, 4, 4, 4)).toContain('the same as');
	expect(compare(1, null, 1, 1, 5)).toBe('');
	expect(compare(1, 5)).toBe('');
});

test('The search on the home page opens a plugin with the keyboard', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const field = page.getByRole('combobox', { name: 'Search or ask' });
	await field.fill('dataview');
	const results = page.getByRole('listbox', { name: 'Results' });
	await expect(results.getByRole('option').first()).toContainText('Dataview');
	await field.press('Enter');
	await expect(page).toHaveURL(/\/plugins\/dataview$/);
});

test('The page of the week keeps its charts and lists, and the homepage leads to it', async ({ page, request }) => {
	const { changes } = await (await request.get('/observatory/page-data/this-week.json')).json();
	const html = await (await request.get('/this-week')).text();
	expect(html.match(/<h1[\s\S]*?<\/h1>/)![0]).toContain('This week in Obsidian plugins');
	expect(html.split('data-testid="story"').slice(1)).toHaveLength(3);
	for (const { id } of [changes.updates.plugins, changes.arrivals, changes.climbing, changes.leaders].flat()) {
		expect(html).toContain(`href="/plugins/${id}"`);
	}

	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: 'This week in Obsidian plugins' }).click();
	await expect(page).toHaveURL(/\/this-week$/);

	// A card can be clicked anywhere, not only on its name
	const cards = page.locator('.link-card');
	expect(await cards.count()).toBeGreaterThanOrEqual(18);
	await cards.filter({ hasText: 'Data & Analytics' }).last().click({ position: { x: 5, y: 5 } });
	await expect(page).toHaveURL(/\/categories\/data-analytics$/);
});

test('The page of the week fits a phone', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/this-week', { waitUntil: 'networkidle' });
	const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
	for (const name of ['Movers', 'Weekly leaders', 'New plugins']) {
		await page.getByRole('button', { name, exact: true }).click();
		expect(await fits(), name).toBe(true);
	}
});

test('Changing the chart does not move the page', async ({ page }) => {
	await page.goto('/this-week', { waitUntil: 'networkidle' });
	const top = async () => (await page.getByRole('heading', { name: 'What changed this week' }).boundingBox())!.y;
	const before = await top();
	for (const name of ['Movers', 'Weekly leaders', 'New plugins']) {
		await page.getByRole('button', { name, exact: true }).click();
		await expect(page.getByTestId('story').filter({ visible: true })).toHaveCount(1);
		expect(await top(), name).toBe(before);
	}
});

test('Tiles fill the chart without overlapping, and every mark leads to a plugin', async ({ request }) => {
	const { changes } = await (await request.get('/observatory/page-data/this-week.json')).json();
	expect(changes.movers.length).toBeGreaterThan(10);
	for (const [size, height] of [['wide', 68], ['narrow', 120]] as const) {
		const tiles: number[][] = changes.movers.map((tile: any) => tile[size]).filter(Boolean);
		expect(tiles.reduce((sum, [, , w, h]) => sum + w * h, 0) / (100 * height)).toBeCloseTo(1, 2);
		for (const [i, [x, y, w, h]] of tiles.entries()) {
			expect(Math.min(x, y, 100 - x - w, height - y - h)).toBeGreaterThan(-0.05);
			for (const [x2, y2, w2, h2] of tiles.slice(i + 1)) {
				const overlap = [Math.min(x + w, x2 + w2) - Math.max(x, x2), Math.min(y + h, y2 + h2) - Math.max(y, y2)];
				expect(Math.min(...overlap)).toBeLessThan(0.05);
			}
		}
	}
	// Gains come first, each side from the biggest change to the smallest
	const signs = changes.movers.map(({ change }: { change: number }) => Math.sign(change));
	expect(signs).toEqual([...signs].sort((a, b) => b - a));
	for (const sign of [1, -1]) {
		const sizes = changes.movers.filter((tile: any) => Math.sign(tile.change) === sign).map((tile: any) => tile.value);
		expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
	}
	const html = await (await request.get('/this-week')).text();
	for (const { id } of [...changes.movers, ...changes.newest, ...changes.places.plugins]) {
		expect(html).toContain(`href="/plugins/${id}"`);
	}
});

test('A different chart opens the page each day', () => {
	const stories = [{}, {}, {}] as Story[];
	const days = ['2026-12-22', '2026-12-23', '2026-12-24'].map((day) => storyOfTheDay(stories, day));
	expect(new Set(days).size).toBe(3);
});

test('An old version that comes back into the counts is not a new release', () => {
	const last = (versions: Array<[string, string]>) => newReleases(versions).at(-1)![0];
	expect(last([['0.9.0', '2026-01-01'], ['0.2.10', '2026-12-19'], ['0.2.11', '2026-12-19']])).toBe('0.9.0');
	expect(last([['1.9.0', '2026-01-01'], ['1.10.0', '2026-12-19']])).toBe('1.10.0');
	// Bible Reference stopped numbering its versions by year
	expect(last([['2025.01.16', '2026-01-01'], ['26.12.17', '2026-12-17']])).toBe('26.12.17');
});

test('The home page fits a phone, and never loads the large chart data', async ({
	page
}) => {
	let loaded = false;
	page.on('request', (request) => {
		if (request.url().endsWith('/observatory/top-plugins.json')) loaded = true;
	});
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/', { waitUntil: 'networkidle' });
	expect(loaded).toBe(false);
	const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
	expect(await fits()).toBe(true);
	// Until the site's font arrives, and where it doesn't, text can be wider
	await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans" !important }' });
	expect(await fits()).toBe(true);

	await page.getByRole('button', { name: 'All time' }).click();
	await page.waitForLoadState('networkidle');
	expect(loaded).toBe(false);
});

test('A plugin that was off the list is not called climbing, and a returning one is not new', () => {
	const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);
	const dates = Array.from({ length: 22 }, (_, i) => day(i + 1));
	const snapshots: Record<string, Record<string, { downloads: number }>> = {
		[day(8)]: { steady: { downloads: 10_000 }, gone: { downloads: 5 } },
		[day(15)]: { steady: { downloads: 20_000 }, back: { downloads: 100 }, gone: { downloads: 5 } },
		[day(16)]: { fresh: { downloads: 10 }, veteran: { downloads: 10_000 } },
		[day(22)]: {
			steady: { downloads: 32_000 },
			back: { downloads: 90_000 },
			returned: { downloads: 900 },
			fresh: { downloads: 50 },
			veteran: { downloads: 10_020 }
		}
	};
	for (const [i, date] of dates.entries()) {
		// Counted on every day, unlike the others
		const total = i <= 7 ? 10_000 : i <= 14 ? 10_000 + (i - 7) * 1500 : 20_500 + (i - 14) * 2000;
		snapshots[date] = { ...snapshots[date], steady: { downloads: total } };
		// Always 1,500 a day. One day never reached the count, so the week after it looks like a rise.
		snapshots[date].missed = { downloads: 10_000 + 1500 * (i < 14 ? i : i - 1) };
	}
	const input = {
		dates,
		firstSeen: new Map([
			['steady', day(1)],
			['back', day(1)],
			['returned', day(2)],
			['gone', day(3)],
			['fresh', day(16)],
			['veteran', day(16)]
		]),
		directory: ['steady', 'back', 'returned', 'fresh', 'veteran', 'missed'].map((id) => ({
			id,
			name: id,
			description: ''
		})),
		readDownloads: (date: string) => snapshots[date] ?? {},
		readListed: (date: string) =>
			date === day(15) ? ['steady', 'back', 'gone', 'uncounted'] : date === day(22) ? ['steady', 'back'] : null
	};
	const week = summarizeWeek(input);

	expect(week.start).toBe(day(16));
	expect(week.weeks.at(-1)).toEqual({ end: day(22), added: 2 });
	// Every full week since the first day, on which all plugins look new
	expect(week.weeks.map(({ end }) => end)).toEqual([day(8), day(15), day(22)]);
	expect(week.weeks[0].added).toBe(2);
	// Counted from the list itself, because the download counts can leave a plugin out
	expect(week.left).toBe(2);
	// Downloads from before a plugin joined the list don't count
	expect(week.arrivals.map(({ id, downloads }) => [id, downloads])).toEqual([
		['fresh', 40],
		['veteran', 20]
	]);
	expect(week.climbing.map(({ id }) => id)).toEqual(['steady']);

	// Without data for the day the week began, how many left is unknown, not zero
	const gap = summarizeWeek({
		...input,
		dates: dates.filter((date) => date !== day(15)),
		readListed: (date) => (date === day(22) ? ['steady'] : null)
	});
	expect(gap.left).toBeNull();
	expect(gap.climbing).toEqual([]);
});

test('The home page leads deeper, with links that look like links', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.getByRole('link', { name: /^All [\d,]+ new this week$/ }).click();
	await expect(page).toHaveURL(/\/new$/);
	await page.goto('/', { waitUntil: 'networkidle' });
	const colors = await page
		// The list of categories is made of rows to pick, which light up under the pointer
		.locator('main a:not(.link-button-main):not([aria-current]):not([aria-hidden]):not(nav a)')
		.evaluateAll((links) => {
			const text = getComputedStyle(document.body).color;
			return links.filter((link) => getComputedStyle(link).color === text).map((link) => link.textContent);
		});
	expect(colors, 'links in the color of plain text').toEqual([]);
});

test('The number of new plugins leads to a page that lists them', async ({ request }) => {
	const week: ThisWeek = await (await request.get('/observatory/this-week.json')).json();
	const added = week.weeks.at(-1)!.added!;
	const home = await (await request.get('/')).text();
	expect(home).toMatch(new RegExp(`<a[^>]*href="/new"[^>]*>All ${added.toLocaleString('en-US')} new this week<`));

	const html = await (await request.get('/new')).text();
	const listed = new Set([...html.matchAll(/data-new-plugin href="\/plugins\/([^"]+)"/g)].map(([, id]) => id));
	// Some have left the list or have no details yet
	expect(listed.size).toBeLessThanOrEqual(added);
	expect(listed.size).toBeGreaterThan(added * 0.9);
	for (const id of [...listed].slice(0, 5)) {
		expect((await request.get(`/plugins/${id}`)).status(), id).toBe(200);
	}
});

test('Picking a category lists only its new plugins, and the address keeps the choice', async ({ page, request }) => {
	const data = await (await request.get('/observatory/page-data/new.json')).json();
	const { id, name, value } = data.categories[0];
	await page.goto('/new', { waitUntil: 'networkidle' });
	await expect(page.locator('[data-new-plugin]')).toHaveCount(data.plugins.length);
	await page.getByRole('link', { name: `${name}, ${value} new plugins` }).click();
	await expect(page).toHaveURL(new RegExp(`/new\\?category=${id}$`));
	await expect(page.locator('[data-new-plugin]')).toHaveCount(value);
	await page.reload();
	await expect(page.locator('[data-new-plugin]')).toHaveCount(value);
	await page.getByRole('link', { name: 'Show all categories' }).click();
	await expect(page.locator('[data-new-plugin]')).toHaveCount(data.plugins.length);
});

test('The page of updates shows the waves after new versions', async ({ page, request }) => {
	const { plugins, waves } = await (await request.get('/observatory/page-data/updates.json')).json();
	for (const { daily, releases, date } of plugins) {
		expect(daily).toHaveLength(28);
		expect(releases.length, date).toBeGreaterThan(0);
		expect(releases.every((day: number) => day >= 0 && day < 28)).toBe(true);
	}
	for (const { before, after } of waves) expect(after).toBeGreaterThan(before);
	const rises = waves.map(({ before, after }: { before: number; after: number }) => after / before);
	expect(rises).toEqual([...rises].sort((a, b) => b - a));

	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/updates', { waitUntil: 'networkidle' });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
	expect(await page.locator('main svg path.fill-orange-500').count()).toBe(plugins.length + waves.length);
});
