import { test, expect } from '@playwright/test';
import { ALL, HOME_RANGE, START_DAYS, biggestStarts, buildExplorer, growthOf, growthSinceStart, offScale, type ExplorerCategory, type ExplorerData } from '../src/lib/downloads/explorer';
import { addSums, allDownloads, sumsOf } from '../src/lib/downloads/all-downloads';
import { formatAbout } from '../src/lib/downloads/axis';
import { buildSeries, toDate, toDay } from '../src/lib/downloads/series';

const START = '2026-01-01';
/** A plugin with these downloads a day */
const plugin = (id: string, perDay: number[]) => {
	let count = 1000;
	const points = [
		{ date: START, count },
		...perDay.map((downloads, i) => ({ date: toDate(toDay(START) + i + 1), count: (count += downloads) }))
	];
	return { id, name: id, description: '', points, series: buildSeries(points)! };
};
const days = (count: number, perDay: number) => new Array<number>(count).fill(perDay);
const noTotal = () => ({ value: 0, weeks: [], running: [] });

test.describe('All downloads together', () => {
	const dates = Array.from({ length: 183 }, (_, i) => toDate(toDay(START) + i));
	const total = (...plugins: ReturnType<typeof plugin>[]) => addSums(plugins.map(({ points }) => sumsOf(points, dates)), dates);

	test('a plugin that left counts for the time it was there, and a new one from its start', () => {
		const stayed = plugin('stayed', days(182, 100));
		const left = plugin('left', days(100, 50));
		const { value, previous, weeks, running } = allDownloads(total(stayed, left), dates, 'quarter');
		expect([value, previous]).toEqual([9100 + 9 * 50, 9100 + 91 * 50]);
		expect(weeks).toHaveLength(182);
		expect([weeks[90], weeks.at(-1)]).toEqual([1050, 700]);
		expect(running.at(-1)).toBe(value);
		expect(allDownloads(total(stayed, left), dates, 'all').value).toBe(1000 + 18_200 + 1000 + 5000);
	});

	test('a missed day and a one-day jump leave the line where it was', () => {
		const perDay = days(182, 100);
		perDay[150] = 0;
		perDay[120] = 50_000;
		const { value, weeks } = allDownloads(total(plugin('a', perDay)), dates, 'quarter');
		expect(value).toBe(9100);
		expect(new Set(weeks.slice(10))).toEqual(new Set([700]));
	});
});

test.describe('What counts as growing', () => {
	test('a lasting rise does, a single jump and a rise that is over do not', () => {
		const steady = growthOf(plugin('a', [...days(30, 100), ...days(30, 200)]).series, 'month')!;
		expect([steady.before, steady.now]).toEqual([700, 1400]);
		expect(steady.weeks).toHaveLength(30);
		expect(steady.weeks.at(-1)).toBe(2);
		const jump = [...days(30, 100), ...days(15, 100), 50_000, ...days(14, 100)];
		expect(growthOf(plugin('b', jump).series, 'month')).toBeNull();
		const over = [...days(30, 100), ...days(20, 300), ...days(10, 50)];
		expect(growthOf(plugin('c', over).series, 'month')).toBeNull();
		expect(growthOf(plugin('d', days(20, 100)).series, 'month')).toBeNull();
	});

	test('a short spike does not lead the list, and its height is not the growth', () => {
		// The mean week of the spike is far above the steady one, the typical week is below it
		const spike = plugin('spike', [...days(30, 100), ...days(8, 130), ...days(7, 3000), ...days(15, 130)]);
		const steady = plugin('steady', [...days(30, 100), ...days(30, 200)]);
		const growth = growthOf(spike.series, 'month')!;
		expect(growth.before).toBe(700);
		expect(growth.now).toBeLessThan(1400);
		const all = { daily: days(60, 200), weekly: days(9, 1400), uncounted: [], unknown: [], gaps: [], total: 0, kept: 0 };
		const { growing } = buildExplorer('small', [spike, steady], all, steady.series.end, START, noTotal).periods.month;
		expect(growing.lines.map(({ id }) => id)).toEqual(['steady', 'spike']);
	});

	test('the newest week has to be clearly above the period before', () => {
		const fading = (last: number) => growthOf(plugin('a', [...days(30, 100), ...days(20, 300), ...days(10, last)]).series, 'month');
		expect(fading(101)).toBeNull();
		expect(fading(110)).not.toBeNull();
	});

	test('a small category asks for fewer downloads, and never for none', () => {
		const rising = (id: string, perDay: number) => plugin(id, [...days(30, perDay), ...days(30, 2 * perDay)]);
		const plugins = [rising('a', 100), rising('b', 9), rising('c', 8), rising('tiny', 1)];
		const all = { daily: days(60, 118), weekly: days(9, 826), uncounted: [], unknown: [], gaps: [], total: 0, kept: 0 };
		const { growing } = buildExplorer('small', plugins, all, plugins[0].series.end, START, noTotal).periods.month;
		expect(growing.floor).toBe(50);
		expect(growing.lines.map(({ id }) => id).sort()).toEqual(['a', 'b', 'c']);
	});
});

test.describe('All time', () => {
	test('growth compares a plugin now with its own first three months', () => {
		const grown = growthSinceStart(plugin('a', [...days(91, 100), ...days(91, 500), ...days(91, 1000)]).series)!;
		expect([grown.before, grown.now]).toEqual([700, 7000]);
		// Four weeks to a point, the newest one full
		expect(grown.weeks).toHaveLength(10);
		expect(grown.weeks.at(-1)).toBe(10);
		const over = [...days(91, 100), ...days(91, 1000), ...days(91, 100)];
		expect(growthSinceStart(plugin('b', over).series)).toBeNull();
		// The two periods would overlap
		expect(growthSinceStart(plugin('c', [...days(80, 100), ...days(80, 900)]).series)).toBeNull();
	});

	test('a correction by Obsidian does not show as growth', () => {
		const perDay = [...days(91, 100), ...days(91, 200), ...days(91, 200)];
		perDay[130] = 90_000;
		const { weeks } = growthSinceStart(plugin('a', perDay).series)!;
		expect(Math.max(...weeks.map((value) => value ?? 0))).toBe(2);
	});

	test('new plugins are compared by their first three months, not by their totals', () => {
		const jump = days(120, 10);
		jump[40] = 20_000;
		const plugins = [
			plugin('slow start', [...days(91, 10), ...days(200, 5000)]),
			plugin('big start', [...days(91, 100), ...days(200, 1)]),
			plugin('one day', jump),
			plugin('young', days(30, 200))
		];
		const { count, compared, lines } = biggestStarts(plugins, '2025-12-31', toDate(toDay(START) + 291));
		expect([count, compared]).toEqual([4, 3]);
		expect(lines.map(({ id, value }) => [id, value])).toEqual([
			['big start', 9100],
			['young', 6000],
			['slow start', 910]
		]);
		for (const { running } of lines) expect(running).toHaveLength(START_DAYS + 1);
		// Whatever was there on the first day of the records had arrived earlier
		expect(biggestStarts(plugins, START, toDate(toDay(START) + 291)).count).toBe(0);
	});
});

test('Each chart has its own colors and says the same as the rest of the site', async ({ request }) => {
	const load = async (path: string) => (await request.get(`/observatory/page-data/${path}.json`)).json();
	const home = await load('home');
	for (const { id, pluginCount } of home.categories) {
		const data: ExplorerData = await load(`explorer/${id}`);
		for (const [range, { downloads, growing, new: added }] of Object.entries(data.periods)) {
			for (const lines of [downloads, growing.lines, added.lines]) {
				expect(new Set(lines.map(({ color }) => color)).size, `${id} ${range}`).toBe(lines.length);
				for (const line of lines) expect(data.plugins[line.id], line.id).toBeTruthy();
			}
			const values = downloads.map(({ value }) => value);
			expect(values).toEqual([...values].sort((a, b) => b - a));
		}
		if (id === 'all') continue;
		const page = await load(`categories/${id}`);
		expect(page.category.pluginCount).toBe(pluginCount);
		expect(data.periods.quarter!.downloads.slice(0, 6).map(({ id }) => id)).toEqual(page.trends.leaders.quarter);
	}
});

test('Picking a category, a view and a period changes the chart in place, and the address keeps it', async ({
	page
}) => {
	const fetched: string[] = [];
	page.on('request', (request) => {
		const [, file] = request.url().match(/explorer\/(.+)\.json$/) ?? [];
		if (file) fetched.push(file);
	});
	await page.goto('/', { waitUntil: 'networkidle' });
	const explorer = page.locator('section[aria-labelledby=explorer-title]');
	const title = explorer.getByRole('heading');
	await expect(title).toHaveText('Most downloaded plugins');
	await explorer.getByRole('button', { name: 'Fastest growing' }).click();
	await expect(title).toHaveText('Fastest growing plugins');
	// The page itself holds what it opens with
	expect(fetched).toEqual([]);

	await explorer.getByRole('link', { name: /^Backup & Sync/ }).click();
	await expect(title).toHaveText('Fastest growing plugins in Backup & Sync');
	await explorer.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(page).toHaveURL('/chart/explorer?view=growing&period=month&category=backup-sync');
	expect(fetched).toEqual(['backup-sync']);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(title).toHaveText('Fastest growing plugins in Backup & Sync');
	await expect(explorer.getByRole('link', { name: /^Open Backup & Sync, / })).toHaveAttribute(
		'href',
		'/categories/backup-sync'
	);
});

test('One line that towers over the others leaves the scale to them', async ({ page, request }) => {
	expect(offScale([{ values: [0, 50, 1000] }, { values: [0, 40, 100] }])).toMatchObject({ top: 105, at: 2, reaches: 1000 });
	expect(offScale([{ values: [0, 250] }, { values: [0, 100] }])).toBeNull();
	expect(offScale([{ values: [0, 250] }])).toBeNull();

	const { periods, plugins } = await (await request.get('/observatory/page-data/explorer/all.json')).json();
	const lines = periods.all.new.lines.map(({ id, running }: { id: string; running: number[] }) => ({ id, values: running }));
	const beyond = offScale<{ id: string; values: number[] }>(lines);
	await page.goto('/#view=new&period=all&category=all', { waitUntil: 'networkidle' });
	await expect(page.locator('#explorer-title')).toHaveText('Biggest plugin launches');
	const label = page.getByTestId('off-scale');
	await expect(label).toHaveCount(beyond ? 1 : 0);
	if (!beyond) return;
	const { name } = plugins[beyond.line.id];
	await expect(label).toContainText(name);
	await page.locator('section[aria-labelledby=explorer-title]').getByRole('button', { name, exact: true }).click();
	await expect(label.filter({ hasText: name })).toHaveCount(0);
});

test('All downloads are one line, with the reason beside the marks on it', async ({ page, request }) => {
	const { periods } = await (await request.get('/observatory/page-data/explorer/all.json')).json();
	await page.goto('/', { waitUntil: 'networkidle' });
	const explorer = page.locator('section[aria-labelledby=explorer-title]');
	await explorer.getByRole('button', { name: 'All downloads' }).click();
	await expect(explorer.getByRole('heading')).toHaveText('All Obsidian plugin downloads');
	await expect(explorer).toContainText(`${formatAbout(periods.quarter.total.value)} downloads in the last 3 months`);
	await expect(explorer.locator('table')).toHaveCount(0);
	await explorer.getByRole('button', { name: 'All time' }).click();
	await expect(page).toHaveURL('/chart/explorer?view=total&period=all&category=all');
	const marks = explorer.getByTestId('moment');
	await expect(marks).toHaveCount(2);
	const chart = explorer.locator('[role=img]');
	await chart.scrollIntoViewIfNeeded();
	const at = (await marks.last().boundingBox())!;
	await page.mouse.move(at.x + at.width / 2, at.y + 40);
	await expect(page.getByTestId('chart-values')).toContainText('Automated downloads mostly stopped');
	await page.mouse.click(at.x + at.width / 2, at.y + 40);
	await expect(page).toHaveURL('/guides/falling-downloads');
	for (const query of ['view=total', 'view=total&period=all', 'view=total&measure=running&category=backup-sync'])
		expect((await page.request.get(`/og/chart/explorer.png?${query}`)).ok()).toBe(true);
});

test('Every view has all time, and the address and the share link keep it', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const explorer = page.locator('section[aria-labelledby=explorer-title]');
	await explorer.getByRole('button', { name: 'All time' }).click();
	await explorer.getByRole('button', { name: 'Fastest growing' }).click();
	await expect(page).toHaveURL('/chart/explorer?view=growing&period=all&category=all');
	await expect(explorer).toContainText('in a typical week of its first three months');
	await expect(explorer.locator('[role=img] path')).toHaveCount(7);
	await explorer.getByRole('button', { name: 'New plugins' }).click();
	await expect(explorer.getByRole('heading')).toHaveText('Biggest plugin launches');
	await expect(explorer.locator('[role=img]').locator('xpath=..')).toContainText('2 months');
	for (const view of ['growing', 'new']) {
		const picture = await page.request.get(`/og/chart/explorer.png?view=${view}&period=all`);
		expect(picture.ok()).toBe(true);
	}
});

test('The scale goes back to downloads after a view that counts in multiples', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', ({ message }) => errors.push(message));
	await page.goto('/', { waitUntil: 'networkidle' });
	const chart = page.locator('section[aria-labelledby=explorer-title] [role=img]');
	await page.getByRole('button', { name: 'Fastest growing' }).click();
	await expect(chart).toContainText('2×');
	await page.getByRole('button', { name: 'Most downloaded' }).click();
	await expect(chart).not.toContainText('×');
	await expect(chart).toContainText('100K');
	expect(errors).toEqual([]);
});

test('A category that does not load leaves the chart as it was and says so', async ({ page }) => {
	await page.route('**/explorer/*.json', (route) => route.abort());
	await page.goto('/', { waitUntil: 'networkidle' });
	const explorer = page.locator('section[aria-labelledby=explorer-title]');
	await explorer.getByRole('link', { name: /^Backup & Sync/ }).click();
	await expect(explorer).toContainText("That didn't load");
	await expect(explorer.getByRole('heading')).toHaveText('Most downloaded plugins');
	await expect(explorer.locator('[role=img] path')).toHaveCount(7);
});

test('Totals that are higher than the ones Obsidian gives say so', async ({ page, request }) => {
	const { periods } = await (await request.get('/observatory/page-data/explorer/all.json')).json();
	const own = async (id: string) =>
		(await (await request.get(`/observatory/plugins/${id}.json`)).json()).downloads.total;
	const higher = [];
	for (const { id, value } of periods.all.downloads) if (value !== (await own(id))) higher.push(id);
	expect(Boolean(periods.all.kept)).toBe(higher.length > 0);
	await page.goto('/#view=downloads&period=all', { waitUntil: 'networkidle' });
	const explorer = page.locator('section[aria-labelledby=explorer-title]');
	await expect(explorer.getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true');
	if (periods.all.kept) await expect(explorer).toContainText(periods.all.kept);
});

test('The category list has whole numbers, and bars that follow the exact counts', async ({ page, request }) => {
	const home = await (await request.get('/observatory/page-data/home.json')).json();
	await page.goto('/', { waitUntil: 'networkidle' });
	const list = page.getByRole('navigation', { name: 'Categories', exact: true });
	const categories = home.categories.filter(({ id }: { id: string }) => id !== ALL);
	const range = HOME_RANGE;
	const counts: number[] = categories.map(({ periods }: ExplorerCategory) => periods[range].downloads);
	for (const text of await list.getByRole('listitem').allInnerTexts()) expect(text).not.toMatch(/\d\.\d/);
	const bars = list.locator('[data-size-bar]');
	// "All categories" has none, because it would make every other bar tiny
	await expect(bars).toHaveCount(categories.length);
	const widths = await bars.evaluateAll((all) => all.map((bar) => parseFloat((bar as HTMLElement).style.width)));
	widths.forEach((width, i) => expect(width).toBeCloseTo((counts[i] / Math.max(...counts)) * 100, 1));
	// A change can be a fall, which a bar from zero can't show
	await page.getByRole('button', { name: 'Fastest growing' }).click();
	await expect(bars).toHaveCount(0);
});
