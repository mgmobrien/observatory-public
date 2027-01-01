import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { packLine, unpackLine } from '../src/lib/downloads/packed-line';
import { bandAt, columns, lineAt, nearest, points } from '../src/lib/downloads/pointing';
import {
	packHeights,
	packMembers,
	skyHeight,
	unpackHeights,
	unpackMembers
} from '../src/lib/downloads/sky';
import { readWeekLink, weekLink } from '../src/lib/downloads/week-link';
import { BUSY, KNOWN, weekLeader } from './listed';

const tip = (page: Page) => page.getByTestId('chart-tip');

/** Moves the mouse to a share of the chart's width */
async function pointAt(page: Page, chart: Locator, share: number) {
	await chart.scrollIntoViewIfNeeded();
	const box = (await chart.boundingBox())!;
	const y = box.y + box.height / 2;
	await page.mouse.move(box.x + box.width * share - 2, y);
	await page.mouse.move(box.x + box.width * share, y);
}

test('The nearest value is read', () => {
	expect(nearest(columns(4), 0)).toBe(0);
	expect(nearest(columns(4), 0.26)).toBe(1);
	expect(nearest(columns(4), 1)).toBe(3);
	expect(nearest(points(3), 0.7)).toBe(1);
	expect(nearest([0.1, 0.11, 0.9], 0.4)).toBe(1);
	expect(nearest([0.5], 0.9)).toBe(0);
});

test('No mark in a chart fades its whole opacity', () => {
	// Browsers blur a stretched chart's marks into blocks while their opacity changes
	const marks = /<(?:g|path|line|rect|circle|polyline|polygon)\s(?:[^>]|=>)*?\btransition(?:-opacity|-all)?(?=[\s"'])/g;
	const found = readdirSync('src', { recursive: true, encoding: 'utf8' })
		.filter((file) => file.endsWith('.svelte'))
		.flatMap((file) => [...readFileSync(`src/${file}`, 'utf8').matchAll(marks)].map(([mark]) => `${file}: ${mark}`));
	expect(found).toEqual([]);
});

test('The line close to the pointer is found, also where it is steep', () => {
	const lines = { flat: [0.2, 0.2, 0.2], steep: [0.3, 0.9, 0.9], gone: [0.5, null, null] };
	const heights = (index: number) =>
		Object.entries(lines).flatMap(([id, values]) => {
			const height = values[index];
			return height === null ? [] : [{ id, height }];
		});
	const at = (x: number, y: number) => lineAt({ x, y, width: 300, height: 300 }, columns(3), heights);
	expect(at(150, 235)).toBe('flat');
	expect(at(150, 35)).toBe('steep');
	// On the way up, far below the value that is read
	expect(at(105, 111)).toBe('steep');
	// Close to nothing, and beside a line that has no value here
	expect(at(250, 120)).toBeNull();
	expect(at(150, 150)).toBeNull();
	const tops = [
		{ id: 'low', height: 0.3 },
		{ id: 'high', height: 0.7 }
	];
	expect(bandAt({ x: 0, y: 80, width: 100, height: 100 }, tops)).toBe('low');
	expect(bandAt({ x: 0, y: 50, width: 100, height: 100 }, tops)).toBe('high');
	expect(bandAt({ x: 0, y: 10, width: 100, height: 100 }, tops)).toBeNull();
});

/** The place on the screen of a line at a share of its length */
const onLine = (line: Locator, share: number) =>
	line.evaluate((element, share) => {
		const path = element as SVGPathElement;
		const point = path.getPointAtLength(path.getTotalLength() * share);
		const { x, y } = point.matrixTransform(path.getScreenCTM()!);
		return { x, y };
	}, share);

for (const [path, section, chart] of [
	['/', 'section[aria-labelledby=explorer-title]', '[role=img]'],
	['/leaders', 'section[aria-labelledby=trends-title]', '[role=img]'],
	['/new', 'main', '[role=img][aria-label^="Downloads of the"]']
]) {
	test(`pointing at a line on ${path} says which one it is`, async ({ page }) => {
		await page.goto(path, { waitUntil: 'networkidle' });
		const lines = page.locator(section).locator(chart).first();
		await lines.evaluate((element) => element.scrollIntoView({ block: 'center' }));
		const names = await page.locator(section).getByTestId('chart-key').first().getByRole('button').allInnerTexts();
		const { x, y } = await onLine(lines.locator('path').first(), 0.5);
		await page.mouse.move(x - 2, y);
		await page.mouse.move(x, y);
		const row = page.locator('[data-pointed]');
		await expect(row).toHaveCount(1);
		const name = (await row.locator('span').last().innerText()).trim();
		expect(names.map((each) => each.trim())).toContain(name);
		// A newcomer's long name can lack the room beside the line
		if (path !== '/new') await expect(page.getByTestId('line-name')).toHaveText(name);
		// The others step back
		await expect(lines.locator('path[class~="[stroke-opacity:0.2]"]')).toHaveCount(names.length - 1);
		await page.mouse.move(2, 2);
		await expect(row).toHaveCount(0);
		await expect(lines.locator('path[class~="[stroke-opacity:0.2]"]')).toHaveCount(0);
	});
}

test('The up and down keys go from line to line', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const chart = page.locator('section[aria-labelledby=trends-title] [role=img]');
	const rows = chart.locator('li');
	await chart.focus();
	await page.keyboard.press('End');
	await expect(chart.locator('[data-pointed]')).toHaveCount(0);
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await expect(rows.nth(1)).toHaveAttribute('data-pointed', '');
	const name = (await rows.nth(1).locator('span').last().innerText()).trim();
	await expect(page.locator('p[aria-live=polite]').last()).toContainText(name);
	// The line stays picked in another week
	await page.keyboard.press('ArrowLeft');
	await expect(chart.locator('[data-pointed]')).toContainText(name);
	await page.keyboard.press('Escape');
	await expect(chart.locator('[data-pointed]')).toHaveCount(0);
});

test('Packed lines keep exact values and unknown weeks', () => {
	const weeks = [0, null, 192499, 35];
	expect(unpackLine(packLine(weeks))).toEqual(weeks);
});

test('The sky keeps its heights and its category', () => {
	const heights = [0, 0.25, 0.5, 1];
	unpackHeights(packHeights(heights)).forEach((height, i) => expect(height).toBeCloseTo(heights[i], 3));
	expect(skyHeight(3, 1_000_000)).toBe(0);
	expect(skyHeight(1_000_000, 1_000_000)).toBe(1);
	const members = unpackMembers(packMembers([0, 5, 6, 13], 14), 14);
	expect(members.flatMap((is, at) => (is ? [at] : []))).toEqual([0, 5, 6, 13]);
});

test('A link to a week holds its last day', () => {
	expect(weekLink('2026-12-22', 2)).toBe('#downloads-2026-12-08');
	expect(readWeekLink('#downloads-2026-12-08')).toBe('2026-12-08');
	expect(readWeekLink('#downloads-title')).toBeNull();
	expect(readWeekLink('#downloads-2026-99-99')).toBeNull();
});

test('The small charts of a plugin page show their values and lead on', async ({ page }) => {
	await page.goto(`/plugins/${BUSY}`, { waitUntil: 'networkidle' });
	const facts = page.getByTestId('plugin-facts');

	const releases = facts.getByLabel(/^Days with new versions/);
	await pointAt(page, releases, 0.6);
	await expect(tip(page)).toContainText('First seen');
	await expect(releases).toHaveAttribute('href', /github\.com\/.+\/releases\/tag\/.+/);

	await facts.locator('ol li').first().hover();
	await expect(tip(page)).toContainText('downloads this week');

	const weeks = facts.getByLabel(/^Downloads in each of the last/);
	await pointAt(page, weeks, 0.3);
	await expect(tip(page)).toContainText(/Week to [A-Z][a-z]+ \d+, 20\d\d/);
	const value = (await tip(page).locator('p').first().innerText()).trim();
	await page.mouse.down();
	await page.mouse.up();
	await expect(page).toHaveURL(/#downloads-20\d\d-\d\d-\d\d$/);
	const chart = page.locator('section[aria-labelledby=downloads-title] [role=img]');
	await expect(chart).toContainText(value);
	await expect(chart).toBeInViewport();

	// The same bar answers again after it was followed
	await pointAt(page, weeks, 0.3);
	await expect(tip(page)).toContainText(value);
});

test('The keyboard reads a chart aloud and follows it', async ({ page }) => {
	await page.goto(`/plugins/${KNOWN.id}`, { waitUntil: 'networkidle' });
	const weeks = page.getByTestId('plugin-facts').getByLabel(/^Downloads in each of the last/);
	await weeks.focus();
	await page.keyboard.press('Home');
	const first = await tip(page).innerText();
	await page.keyboard.press('ArrowRight');
	await expect(tip(page)).not.toHaveText(first);
	await expect(page.locator('p[aria-live=polite]').last()).toContainText('Week to');
	await page.keyboard.press('Escape');
	await expect(tip(page)).toHaveCount(0);
});

test('A line in a list opens that week on the plugin page', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const line = page.locator('tbody tr').first().locator('a[aria-hidden]');
	await pointAt(page, line, 0.5);
	await expect(tip(page)).toContainText('Open this week in the full chart');
	const value = (await tip(page).locator('p').first().innerText()).trim();
	await page.mouse.down();
	await page.mouse.up();
	await expect(page).toHaveURL(/\/plugins\/.+#downloads-/);
	await expect(page.locator('section[aria-labelledby=downloads-title] [role=img]')).toContainText(value);
});

test('Picking a week with releases marks them in the list of versions', async ({ page }) => {
	await page.goto(`/plugins/${BUSY}`, { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=downloads-title]');
	await section.locator('[data-testid=release-marks] span').last().click();
	await expect(section.locator('[data-marked] a').first()).toBeInViewport();
});

for (const [path, chart, text] of [
	['/categories', 'li a[aria-hidden]', /Week to/],
	['/new', '[aria-label^="Downloads of the"]', /later|First count/],
	['/new', '[aria-label^="Plugins by downloads"]', /plugins? with|with/],
	['/departed', 'figure a', /departures?/]
] as const) {
	test(`${path} answers the pointer at ${chart}`, async ({ page }) => {
		await page.goto(path, { waitUntil: 'networkidle' });
		await pointAt(page, page.locator('main').locator(chart).first(), 0.4);
		await expect(tip(page)).toContainText(text);
	});
}

for (const [story, chart, text] of [
	['Movers', 'ul[aria-label^="Plugins that gained"] a', /(more|fewer) downloads than the week before/],
	['Weekly leaders', 'a[href*="#downloads-"]', /\d(st|nd|rd|th) with [\d,]+ downloads in the week to/],
	['New plugins', 'ul[aria-label^="New plugins by downloads"] a', /downloads this week, arrived on/]
] as const) {
	test(`This week's ${story} chart answers the pointer`, async ({ page }) => {
		await page.goto('/this-week', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: story }).click();
		await pointAt(page, page.getByTestId('story').locator(chart).first(), 0.5);
		await expect(tip(page)).toContainText(text);
	});
}

test('A dot on a plugin page and a tile of a category say what they stand for', async ({ page }) => {
	await page.goto(`/plugins/${KNOWN.id}`, { waitUntil: 'networkidle' });
	await pointAt(page, page.locator('ul[aria-label*="the age of their latest version"] a').first(), 0.5);
	await expect(tip(page)).toContainText('latest version');
	await page.goto('/categories', { waitUntil: 'networkidle' });
	await pointAt(page, page.locator('ul[aria-label^="Categories by"] a').first(), 0.5);
	await expect(tip(page)).toContainText('downloads this week');
	await page.goto('/makers', { waitUntil: 'networkidle' });
	await pointAt(page, page.locator('ul[aria-label^="Most downloaded makers"] a').first(), 0.5);
	await expect(tip(page)).toContainText('downloads this week');
});

test('The bars on the updates page show each day and open its week', async ({ page }) => {
	await page.goto('/updates', { waitUntil: 'networkidle' });
	const main = page.locator('main');
	const card = main.getByLabel(/^Downloads of .+ on each of the last 28 days$/).first();
	await pointAt(page, card, 0.5);
	await expect(tip(page)).toContainText(/downloads?\s*[A-Z][a-z]{2} \d+, 20\d\d/);
	const line = main.locator('a[aria-hidden][href*="#downloads-"]').first();
	await pointAt(page, line, 0.5);
	await page.mouse.down();
	await page.mouse.up();
	await expect(page).toHaveURL(/\/plugins\/.+#downloads-/);
});

test('The dots of the timeline in the Dataview guide say what happened', async ({ page }) => {
	await page.goto('/guides/dataview-datacore-or-bases', { waitUntil: 'networkidle' });
	await pointAt(page, page.getByRole('link', { name: /^Bases, August 2025/ }), 0.5);
	await expect(tip(page)).toContainText('Bases launched');
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });

	test('the first tap shows a value and the second one follows it', async ({ page }) => {
		await page.goto(`/plugins/${KNOWN.id}`, { waitUntil: 'networkidle' });
		const weeks = page.getByTestId('plugin-facts').getByLabel(/^Downloads in each of the last/);
		await weeks.scrollIntoViewIfNeeded();
		await weeks.tap({ position: { x: 20, y: 30 } });
		await expect(tip(page)).toContainText('Week to');
		await expect(page).toHaveURL(`/plugins/${KNOWN.id}`);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
		await weeks.tap({ position: { x: 20, y: 30 } });
		await expect(page).toHaveURL(/#downloads-/);
	});

	test('a tile shows its numbers first and opens on the second tap', async ({ page }) => {
		await page.goto('/categories', { waitUntil: 'networkidle' });
		const tile = page.locator('ul[aria-label^="Categories by"] a').nth(3);
		await tile.tap();
		await expect(tip(page)).toContainText('downloads this week');
		await expect(page).toHaveURL(/\/categories$/);
		await tile.tap();
		await expect(page).toHaveURL(/\/categories\/.+/);
	});

	for (const [path, chart, words] of [
		[`/plugins/${BUSY}`, 'section[aria-labelledby=downloads-title] [role=img]', 'New version'],
		['/makers/yishentu', '[role=group][aria-label^="Weekly downloads"]', 'New version'],
		['/leaders', 'section[aria-labelledby=trends-title] [role=img]', weekLeader]
	]) {
		test(`the key of the chart on ${path} is on the screen when the chart comes up`, async ({ page }) => {
			await page.goto(path, { waitUntil: 'networkidle' });
			const key = page.getByTestId('chart-key').filter({ hasText: words });
			await expect(key).toBeVisible();
			const [above, below] = [(await key.boundingBox())!, (await page.locator(chart).first().boundingBox())!];
			expect(above.y + above.height).toBeLessThanOrEqual(below.y);
			expect(below.y - above.y).toBeLessThan(300);
		});
	}

	test('tapping a mark shows its version and date, and a second tap lists it', async ({ page }) => {
		await page.goto(`/plugins/${BUSY}`, { waitUntil: 'networkidle' });
		const section = page.locator('section[aria-labelledby=downloads-title]');
		const marks = section.getByTestId('release-marks');
		await marks.scrollIntoViewIfNeeded();
		await marks.tap({ position: { x: 100, y: 14 } });
		await expect(section.locator('[role=img]')).toContainText(/[\d.]+, first seen [A-Z][a-z]{2} \d+/);
		await expect(section.locator('[data-marked]')).toHaveCount(0);
		await marks.tap({ position: { x: 100, y: 14 } });
		await expect(section.locator('[data-marked] a').first()).toBeInViewport();
	});

	test("tapping a mark on a maker's page shows its version and week", async ({ page }) => {
		await page.goto('/makers/yishentu', { waitUntil: 'networkidle' });
		const row = page.locator('li', { has: page.locator('[data-marks]') }).first();
		await row.locator('[data-marks]').tap({ position: { x: 100, y: 10 } });
		await expect(row).toContainText(/Week to [A-Z][a-z]{2} \d+/);
		await expect(row).toContainText(/New: [\d.]+/);
	});

	test('the numbers of a bar stay on the screen, wherever the bar is', async ({ page }) => {
		await page.goto(`/plugins/${BUSY}`, { waitUntil: 'networkidle' });
		const section = page.locator('section[aria-labelledby=downloads-title]');
		const chart = section.locator('[role=img]');
		await chart.scrollIntoViewIfNeeded();
		const { width } = (await chart.boundingBox())!;
		for (const at of [0.05, 0.3, 0.45, 0.55, 0.7, 0.95]) {
			await chart.tap({ position: { x: width * at, y: 150 } });
			const box = (await section.getByTestId('chart-values').boundingBox())!;
			expect(box.x, `at ${at}`).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width, `at ${at}`).toBeLessThanOrEqual(page.viewportSize()!.width);
		}
	});

	test('a tap on a line says which one it is, and a tap on another one changes it', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		const chart = page.locator('section[aria-labelledby=explorer-title] [role=img]');
		await chart.evaluate((element) => element.scrollIntoView({ block: 'center' }));
		const row = chart.locator('[data-pointed]');
		const read = async (line: number) => {
			const { x, y } = await onLine(chart.locator('path').nth(line), 0.98);
			await page.touchscreen.tap(x, y);
			await expect(row).toHaveCount(1);
			return row.innerText();
		};
		const first = await read(0);
		expect(await read(6)).not.toBe(first);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
	});

	test('two dots of a timeline that touch each other can both be read', async ({ page }) => {
		await page.goto('/guides/dataview-datacore-or-bases', { waitUntil: 'networkidle' });
		await page.getByRole('link', { name: /^Dataview, March 2025/ }).tap();
		await expect(tip(page)).toContainText('Dataview, March 2025');
		const april = page.getByRole('link', { name: /^Dataview, April 2025/ });
		await april.tap();
		await expect(tip(page)).toContainText('Dataview, April 2025');
		await expect(page).toHaveURL(/dataview-datacore-or-bases$/);
		await april.tap();
		await expect(page).toHaveURL(/\/plugins\/dataview$/);
	});
});

test('Every dot in the sky of plugins names its plugin and opens it', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const sky = page.getByTestId('sky');
	await sky.focus();
	await page.keyboard.press('End');
	await expect(tip(page)).toContainText(/[\d,]+ downloads in total, .+ this week, on the list since/);
	const name = (await tip(page).locator('p').first().innerText()).trim();

	// The same plugin answers to the mouse
	const dot = (await sky.locator('xpath=preceding-sibling::span[1]').boundingBox())!;
	await page.keyboard.press('Escape');
	await expect(tip(page)).toHaveCount(0);
	await page.mouse.move(dot.x + dot.width / 2 - 1, dot.y + dot.height / 2);
	await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
	await expect(tip(page)).toContainText(name);
	await page.mouse.click(dot.x + dot.width / 2, dot.y + dot.height / 2);
	await expect(page).toHaveURL(/\/plugins\/.+/);
	await expect(page.locator('h1')).toContainText(name);
});

test('The sky shows the measure that is chosen, also when the names come late or never', async ({
	page
}) => {
	let requests = 0;
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	await page.route(/sky-plugins\.json/, async (route) => {
		requests++;
		await held;
		await route.continue();
	});
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=sky-title]');
	const total = section.getByRole('button', { name: 'Downloads in total' });
	const week = section.getByRole('button', { name: 'This week' });
	const scale = section.getByText('1M', { exact: true });
	await expect(scale).toBeVisible();
	await week.click();
	await total.click();
	const loaded = page.waitForResponse(/sky-plugins\.json/);
	answer();
	await loaded;
	await page.waitForTimeout(700);
	await expect(scale).toBeVisible();
	await week.click();
	await expect(scale).toHaveCount(0);
	expect(requests).toBe(1);

	await page.unroute(/sky-plugins\.json/);
	requests = 0;
	await page.route(/sky-plugins\.json/, (route) => {
		requests++;
		return route.abort();
	});
	await page.reload({ waitUntil: 'networkidle' });
	await week.click();
	await expect(section.getByRole('alert')).toBeVisible();
	await expect(total).toHaveAttribute('aria-pressed', 'true');
	const box = (await page.getByTestId('sky').boundingBox())!;
	for (let i = 0; i < 10; i++) await page.mouse.move(box.x + 200 + 10 * i, box.y + 200);
	await page.waitForTimeout(300);
	expect(requests).toBe(1);
});

test('Empty sky leads nowhere', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const sky = page.getByTestId('sky');
	await sky.evaluate((element) => element.scrollIntoView({ block: 'center' }));
	const box = (await sky.boundingBox())!;
	const names = page.waitForResponse(/sky-plugins\.json/);
	await page.mouse.move(box.x + 58, box.y + box.height - 6);
	await page.mouse.move(box.x + 60, box.y + box.height - 6);
	await names;
	await page.mouse.move(box.x + 62, box.y + box.height - 6);
	await page.mouse.click(box.x + 62, box.y + box.height - 6);
	await expect(tip(page)).toHaveCount(0);
	await expect(page).toHaveURL(/\/plugins$/);
});

test.describe('On a phone', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

	test('The first tap on the sky names a plugin and the second opens it', async ({ page }) => {
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const sky = page.getByTestId('sky');
		await sky.scrollIntoViewIfNeeded();
		const box = (await sky.boundingBox())!;
		const [x, y] = [box.x + box.width * 0.5, box.y + box.height * 0.55];
		await page.touchscreen.tap(x, y);
		await expect(tip(page)).toContainText('downloads in total');
		await expect(page).toHaveURL(/\/plugins$/);
		await page.touchscreen.tap(x, y);
		await expect(page).toHaveURL(/\/plugins\/.+/);
	});
});

test('The leaders can be added up over any period', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const trends = page.locator('section[aria-labelledby=trends-title]');
	const chart = trends.getByRole('img', { name: /^Line chart/ });
	await expect(trends.getByText('Weekly downloads', { exact: true })).toBeVisible();
	await trends.getByRole('button', { name: 'Running total' }).click();
	for (const period of ['Week', 'Month', '3 months', '6 months', 'Year', 'All time']) {
		await trends.getByRole('button', { name: period, exact: true }).click();
		await chart.focus();
		await page.keyboard.press('End');
		const leader = trends.locator('ol li').first();
		const sum = (await leader.locator('.font-semibold').innerText()).trim();
		await expect(chart, period).toContainText(sum);
		await expect(chart, period).toContainText(await leader.locator('a').innerText());
	}
	await trends.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(trends.getByText(/^Total downloads since/)).toBeVisible();
	await trends.getByRole('button', { name: 'Per day' }).click();
	await expect(trends.getByText('Daily downloads, as a 7-day average')).toBeVisible();
});

test('A click on a name in the key hides its line, and the scale follows', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=trends-title]');
	const first = section.getByTestId('chart-key').getByRole('button').first();
	const name = (await first.innerText()).trim();
	const chart = section.getByRole('img', { name: /^Line chart/ });
	const read = async () => {
		await chart.focus();
		await page.keyboard.press('End');
		return chart.innerText();
	};
	expect(await read()).toContain(name);
	const lines = await chart.locator('path').count();
	await first.focus();
	await page.keyboard.press('Enter');
	await expect(first).toHaveAttribute('aria-pressed', 'false');
	await expect(chart.locator('path')).toHaveCount(lines - 1);
	expect(await read()).not.toContain(name);
	await first.click();
	await expect(first).toHaveAttribute('aria-pressed', 'true');
	expect(await read()).toContain(name);
});

test('The marks of new versions can be hidden and shown', async ({ page }) => {
	await page.goto(`/plugins/${BUSY}`, { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=downloads-title]');
	const versions = section.getByTestId('chart-key').getByRole('button', { name: 'New version' });
	const marks = section.getByTestId('release-marks').locator('span');
	const count = await marks.count();
	expect(count).toBeGreaterThan(0);
	await versions.click();
	await expect(marks).toHaveCount(0);
	await versions.click();
	await expect(marks).toHaveCount(count);
});

for (const [path, label, file] of [
	['/categories', 'Categories by downloads', 'categories'],
	['/makers', 'Most downloaded makers', 'makers']
]) {
	test(`The treemap on ${path} fetches a longer period only when it is picked`, async ({ page }) => {
		const fetched: string[] = [];
		page.on('request', (request) => {
			const { pathname } = new URL(request.url());
			if (pathname.includes('/page-data/periods/')) fetched.push(pathname);
		});
		await page.goto(path, { waitUntil: 'networkidle' });
		expect(fetched).toEqual([]);
		const tile = page.locator(`ul[aria-label="${label}"] a`).first();
		await tile.hover();
		await expect(tip(page)).toContainText('downloads this week');
		const before = await page.getByTestId('period').innerText();
		await page.getByRole('button', { name: 'Month', exact: true }).click();
		await expect(page.getByText(/over the last 30 days/)).toBeVisible();
		await expect(page.getByTestId('period')).not.toHaveText(before);
		await tile.hover();
		await expect(tip(page)).toContainText('downloads in 30 days');
		expect(fetched).toEqual([`/observatory/page-data/periods/${file}.json`]);
	});
}

test('The treemap keeps its period and says so when a longer one does not load', async ({ page }) => {
	await page.route('**/page-data/periods/categories.json', (route) => route.abort());
	await page.goto('/categories', { waitUntil: 'networkidle' });
	const picker = page.getByRole('button', { name: 'Month', exact: true });
	await picker.click();
	await expect(page.getByRole('alert')).toContainText("didn't load");
	await expect(page.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await page.unroute('**/page-data/periods/categories.json');
	await picker.click();
	await expect(page.getByText(/over the last 30 days/)).toBeVisible();
});

test("A maker's chart opens with its period marked, also when every plugin is young", async ({ page }) => {
	for (const login of ['yishentu', 'zsviczian']) {
		await page.goto(`/makers/${login}`, { waitUntil: 'networkidle' });
		const periods = page
			.getByRole('region', { name: /^Weekly downloads of/ })
			.getByRole('group', { name: 'Period' })
			.getByRole('button');
		await expect(periods.and(page.locator('[aria-pressed=true]'))).toHaveCount(1);
	}
});

test('A longer period that fails after someone went back says nothing', async ({ page }) => {
	let fail = () => {};
	const left = new Promise<void>((resolve) => (fail = resolve));
	await page.route('**/page-data/periods/makers.json', async (route) => {
		await left;
		await route.abort();
	});
	await page.goto('/makers', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Month', exact: true }).click();
	const week = page.getByRole('button', { name: 'Week', exact: true });
	await week.click();
	const failed = page.waitForEvent('requestfailed');
	fail();
	await failed;
	await page.waitForTimeout(200);
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(week).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByTestId('help').first()).not.toContainText('automated requests');
});

test('Long periods say that automated requests are part of the change', async ({ page }) => {
	await page.goto('/categories', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Year', exact: true }).first().click();
	await page.getByRole('button', { name: 'About this chart' }).first().click();
	await expect(page.getByTestId('help').first()).toContainText('automated requests');
});

test('The earlier period stands beside a thin line, never in a shaded box', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=trends-title]');
	const chart = section.getByRole('img', { name: /^Line chart/ });
	await section.getByRole('button', { name: 'Year', exact: true }).click();
	await expect(section.getByText('The 12 months before', { exact: true })).toBeVisible();
	await expect(chart.locator('rect')).toHaveCount(0);
	// The line between the periods, and new years that are not too close to it or to the edge
	const at = await chart.getByTestId('divider').evaluateAll((lines) => lines.map((line) => parseFloat((line as HTMLElement).style.left)));
	expect(at).toContain(50);
	for (const [i, one] of at.entries()) for (const other of at.slice(i + 1)) expect(Math.abs(one - other)).toBeGreaterThan(4);
	await section.getByRole('button', { name: 'All time', exact: true }).click();
	expect(await chart.getByTestId('divider').count()).toBeGreaterThan(2);
});
