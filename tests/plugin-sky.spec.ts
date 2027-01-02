import { expect, test, type Page } from '@playwright/test';
import type { SkyMore } from '../src/lib/downloads/sky';
import {
	across,
	arrivalLevels,
	around,
	between,
	clusters,
	FULL,
	isFull,
	joinYears,
	levelIn,
	slid,
	valueSpans,
	zoomed
} from '../src/lib/downloads/sky-arrange';

const more: SkyMore = {
	dataDate: '2026-12-23',
	categories: [
		{ id: 'a', name: 'A' },
		{ id: 'b', name: 'B' },
		{ id: 'empty', name: 'Empty' }
	],
	category: [0, 0, 1, 0, 1, 0],
	updated: [48_000, 24, 0, 700, 9000, 20_000],
	stars: [0, 1, 10, 99, null, 1500],
	versions: [1, 2, 3, 29, 300, null],
	maker: [0, 1, 1, 0, 0, 0]
};
const heights = [0.9, 0.2, 0.7, 0.5, 0.1, 0.3];

test('Each category is a round cluster of its own, with the most downloaded in the middle', () => {
	const { x, y, clusters: found } = clusters(more, heights, 2);
	expect(found.map(({ id, count }) => [id, count])).toEqual([['a', 4], ['b', 2]]);
	const out = (at: number, group: number) =>
		Math.hypot((x[at] - found[group].x) * 2, y[at] - found[group].y);
	expect(out(0, 0)).toBeCloseTo(0, 5);
	expect(out(2, 1)).toBeCloseTo(0, 5);
	expect(out(3, 0)).toBeLessThan(out(5, 0));
	expect(out(5, 0)).toBeLessThan(out(1, 0));
	const [a, b] = found;
	expect(Math.hypot((a.x - b.x) * 2, a.y - b.y)).toBeGreaterThan(a.ry + b.ry);
	for (const { x, y, r, ry } of found) {
		expect(Math.min(x - r, y - ry)).toBeGreaterThan(-0.001);
		expect(Math.max(x + r, y + ry)).toBeLessThan(1.001);
	}
});

test('An unknown number has no place, and the newest version is on the right', () => {
	const stars = across('stars', 6, more);
	expect(stars[0]).toBe(0);
	expect(stars[4]).toBeNaN();
	expect(stars[5]).toBeCloseTo(1, 5);
	const updated = across('updated', 6, more);
	expect(updated[0]).toBeCloseTo(0, 5);
	expect(updated[2]).toBe(1);
	expect(updated[1]).toBeGreaterThan(updated[3]);
});

test('The parts below an arrangement hold every plugin once', () => {
	for (const arrangement of ['updated', 'stars', 'versions'] as const) {
		const x = across(arrangement, 6, more);
		const spans = valueSpans(arrangement, more, FULL);
		x.forEach((place, at) => {
			const holding = spans.filter(({ x0, x1 }) => place >= x0 && place < x1);
			expect(holding, `${arrangement} ${at}`).toHaveLength(Number.isNaN(place) ? 0 : 1);
		});
	}
	const spans = valueSpans('stars', more, FULL);
	const ten = spans.find(({ x0, x1 }) => across('stars', 6, more)[3] >= x0 && across('stars', 6, more)[3] < x1);
	expect(ten?.what).toBe('have 10 to 99 stars');
});

test('Years open into months, and months into days', () => {
	const arrivals = {
		count: 6,
		reviewed: 4,
		reviewDate: '2026-05-12',
		years: [
			{ year: '2025', at: 0 },
			{ year: '2026', at: 3 }
		],
		arrived: ['2025-01-03', '2025-01-09', '2025-02-01', '2026-01-01', '2026-05-12', '2026-06-01']
	};
	const levels = arrivalLevels(arrivals);
	const wide = levelIn(levels, FULL, 3);
	expect(wide.map(({ what }) => what)).toEqual([
		'arrived in 2025',
		'arrived in 2026 before May 12',
		'arrived since May 12, 2026'
	]);
	const inYear = { ...FULL, x0: wide[0].x0, x1: wide[0].x1 };
	const months = levelIn(levels, inYear, 2);
	expect(months[0].what).toBe('arrived in January 2025');
	expect(months.map(({ label }) => label)).toEqual(['Jan 2025', 'Feb', 'Jan 2026', 'May', 'Jun']);
	const days = levelIn(levels, { ...FULL, x0: months[0].x0, x1: months[0].x1 }, 2);
	expect(days[0]).toMatchObject({ label: 'Jan 3', what: 'arrived on January 3, 2025' });
	// A single day still has its label, and leads back to its month and year
	const day = { ...FULL, x0: days[0].x0, x1: days[0].x1 };
	expect(levelIn(levels, day, 2)).toBe(days);
	const month = around(levels, day)!;
	expect(month.parts[month.at].what).toBe('arrived in January 2025');
	const year = around(levels, { ...FULL, x0: months[0].x0, x1: months[0].x1 })!;
	expect(year.parts[year.at].what).toBe('arrived in 2025');
	expect(around(levels, inYear)).toBeNull();
	// Before the names have loaded, only the years are known
	expect(levelIn(arrivalLevels({ ...arrivals, arrived: null }), inYear, 2)).toEqual(wide);
});

test('Years without room for a label of their own share one', () => {
	const arrivals = {
		count: 100,
		reviewed: 40,
		reviewDate: '2026-05-12',
		years: ['2020', '2021', '2022', '2025', '2026'].map((year, i) => ({ year, at: [0, 2, 5, 20, 38][i] })),
		arrived: null
	};
	const labelsAt = (width: number) =>
		joinYears(arrivalLevels(arrivals)[0], (x) => x * width, (label) => label.length * 6.6 + 8);
	expect(labelsAt(1000).map(({ label }) => label)).toEqual(['2020–22', '2025–26', 'Since May 12, 2026']);
	// Parts that begin later, and ones that were joined twice, say so
	expect(labelsAt(1000)[1].what).toBe('arrived from 2025 on, but before May 12, 2026');
	for (let width = 150; width < 1500; width += 10)
		for (const { what } of labelsAt(width)) expect(what).not.toMatch(/(\b2026).*\1/);
	const [phone, green] = labelsAt(200);
	expect([phone.label, phone.what]).toEqual(['2020–26', 'arrived before May 12, 2026']);
	expect(phone.x1).toBe(green.x0);
});

test('Years after the review date belong to the green part, which runs to today', () => {
	const arrivals = {
		count: 100,
		reviewed: 40,
		reviewDate: '2026-05-12',
		years: ['2025', '2026', '2027', '2028'].map((year, i) => ({ year, at: [0, 30, 60, 99][i] })),
		arrived: null
	};
	const [wide] = arrivalLevels(arrivals);
	expect(wide.map(({ label }) => label)).toEqual(['2025', '2026', 'Since May 12, 2026']);
	expect(wide[2].x1).toBeGreaterThanOrEqual(1);
	for (let width = 150; width < 1500; width += 10) {
		const parts = joinYears(wide, (x) => x * width, (label) => label.length * 6.6 + 8);
		expect(parts.at(-1)).toEqual(wide[2]);
	}
	// The months inside it still show, with the year on the first one
	const arrived = Array.from({ length: 100 }, (_, at) => (at < 30 ? '2025-11-03' : at < 40 ? '2026-04-02' : at < 60 ? '2026-12-30' : '2027-01-01'));
	expect(arrivalLevels({ ...arrivals, arrived })[1].at(-1)!.label).toBe('Jan 2027');
});

test('Zooming keeps the point under the pointer and never leaves the picture', () => {
	const near = zoomed(FULL, 0.5, 0.25, 0.5);
	expect(near.x0 + 0.25 * (near.x1 - near.x0)).toBeCloseTo(0.25, 5);
	expect(isFull(zoomed(near, 10, 0.9, 0.1))).toBe(true);
	expect(zoomed(FULL, 0.5, 1, 1)).toMatchObject({ x1: 1, y1: 1 });
});

test('Sliding stops at the ends, and the way to another view zooms evenly', () => {
	const near = { x0: 0.5, x1: 0.6, y0: 0, y1: 1 };
	expect(slid(near, 0.2, 0.5).x0).toBeCloseTo(0.7, 5);
	expect(slid(near, 3, 0)).toMatchObject({ x1: 1, y0: 0, y1: 1 });
	expect(slid(near, -3, 0).x0).toBeCloseTo(0, 5);
	const deep = { ...near, x0: 0.5, x1: 0.51 };
	const middle = between(FULL, deep, 0.5);
	expect(middle.x1 - middle.x0).toBeCloseTo(0.1, 5);
	for (const [share, view] of [[0, FULL], [1, deep]] as const) {
		const at = between(FULL, deep, share);
		expect([at.x0, at.x1]).toEqual([expect.closeTo(view.x0, 5), expect.closeTo(view.x1, 5)]);
	}
	const aside = between(near, slid(near, 0.2, 0), 0.5);
	expect(aside.x0).toBeCloseTo(0.6, 5);
});

const sectionOf = (page: Page) => page.locator('section[aria-labelledby=sky-title]');
/** The arrival of names shows that the dots have landed */
const settled = (page: Page) => page.waitForTimeout(1500);

test('A year opens, leads to the next one and back', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const title = page.locator('#sky-title');
	const { years } = await (await page.request.get('/observatory/page-data/sky.json')).json();
	const at = (year: string) => years.find((one: { year: string }) => one.year === year).at;
	await section.getByRole('button', { name: 'Zoom in on 2023' }).click();
	await expect(title).toHaveText(`${(at('2024') - at('2023')).toLocaleString('en-US')} plugins arrived in 2023`);
	await settled(page);
	await expect(section.getByRole('button', { name: 'Zoom in on Aug' })).toBeVisible();
	await section.getByRole('button', { name: 'Go to 2024' }).click();
	await expect(title).toHaveText(/^\d+ plugins arrived in 2024$/);
	await settled(page);
	// Only what is in view can be read
	await page.getByTestId('sky').focus();
	await page.keyboard.press('End');
	await expect(page.getByTestId('chart-tip')).toContainText(/on the list since [A-Z][a-z]+ \d+, 2024/);
	await section.getByRole('button', { name: 'Zoom out', exact: true }).click();
	await expect(title).toContainText("in Obsidian's list arrived since May 2026");
});

test('The plugins can be arranged in other ways', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', ({ message }) => errors.push(message));
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const title = page.locator('#sky-title');
	const arrange = section.getByRole('group', { name: 'Arrange the plugins by' });
	const sky = page.getByTestId('sky');
	for (const [name, finding, note] of [
		['Latest version', /most downloaded plugins had no new version/, /latest version on [A-Z]/],
		['GitHub stars', /most stars on GitHub/, /[\d,]+ stars? on GitHub/],
		['Number of versions', /versions or fewer/, /[\d,]+ versions? on GitHub/],
		['Category', /is the largest cluster/, /on the list since .+, in [A-Z]/]
	] as const) {
		await arrange.getByRole('button', { name }).click();
		await expect(title).toHaveText(finding);
		await settled(page);
		await sky.focus();
		await page.keyboard.press('End');
		await expect(page.getByTestId('chart-tip')).toContainText(note);
		await page.keyboard.press('Escape');
		await sky.blur();
	}
	await section.getByRole('button', { name: 'AI Assistance', exact: true }).click();
	await expect(title).toHaveText(/^[\d,]+ plugins have AI Assistance as their main category$/);
	await expect(section.getByRole('link', { name: 'Open the category' })).toHaveAttribute(
		'href',
		'/categories/ai-assistance'
	);
	expect(errors).toEqual([]);
});

test('A box drawn with the mouse zooms in and opens no plugin', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const box = (await page.getByTestId('sky').boundingBox())!;
	await page.mouse.move(box.x + 60, box.y + 150);
	await page.mouse.down();
	await page.mouse.move(box.x + 160, box.y + 200);
	await page.mouse.move(box.x + 300, box.y + 330);
	await page.mouse.up();
	await expect(page.locator('#sky-title')).toHaveText(/^[\d,]+ plugins arrived from .+ to .+$/);
	await expect(page).toHaveURL(/\/plugins\/chart\/sky\?at=[\d-]+,[\d-]+$/);
});

test('Zooming out counts every plugin that comes back', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const title = page.locator('#sky-title');
	await section.getByRole('button', { name: 'Number of versions' }).click();
	await settled(page);
	const closer = section.getByRole('button', { name: 'Zoom in', exact: true });
	await closer.click();
	await expect(title).toHaveText(/^[\d,]+ plugins in this part of the sky$/);
	const first = await title.innerText();
	await closer.click();
	await expect(title).not.toHaveText(first);
	await section.getByRole('button', { name: 'Zoom out', exact: true }).click();
	await expect(title).toHaveText(first);
	await section.getByRole('button', { name: 'Show all' }).click();
	await expect(title).toHaveText(/versions or fewer/);
	await expect(section.getByRole('button', { name: 'Zoom out', exact: true })).toBeDisabled();
});

test('Moving the picture under a resting mouse closes the box of the plugin that was there', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const sky = page.getByTestId('sky');
	const tip = page.getByTestId('chart-tip');
	await section.getByRole('button', { name: /^Zoom in on 202/ }).last().click();
	await settled(page);
	const box = (await sky.boundingBox())!;
	const onADot = async () => {
		await expect(async () => {
			// Always onto it anew, because the names of the plugins may still load
			await page.mouse.move(box.x + 5, box.y + 5);
			await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.62, { steps: 3 });
			await expect(tip).toBeVisible({ timeout: 300 });
		}).toPass();
	};
	await onADot();
	await page.mouse.wheel(60, 0);
	await expect(tip).toBeHidden();
	await expect(sky).toHaveAttribute('href', '/plugins');
	await onADot();
	await page.keyboard.down('Control');
	await page.mouse.wheel(0, -40);
	await page.keyboard.up('Control');
	await expect(tip).toBeHidden();
	await expect(sky).toHaveAttribute('href', '/plugins');
});

test('The box waits while the mouse hurries, and stands on the side that the mouse comes from', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const sky = page.getByTestId('sky');
	const tip = page.getByTestId('chart-tip');
	const box = (await sky.boundingBox())!;
	const y = box.y + box.height * 0.6;
	// The first move loads the names of the plugins
	await page.mouse.move(box.x + 300, y);
	await expect(async () => {
		await page.mouse.move(box.x + 300, y + 1);
		await page.mouse.move(box.x + 300, y);
		await expect(tip).toBeVisible({ timeout: 300 });
	}).toPass();
	/** Moves along the crowded middle, and says how often the box was open on the way */
	const go = async (from: number, to: number, step: number) => {
		let open = 0;
		let steps = 0;
		for (let x = from; to > from ? x <= to : x >= to; x += to > from ? step : -step) {
			await page.mouse.move(box.x + x, y);
			await page.waitForTimeout(12);
			steps++;
			// Not on the first ones, when the mouse only begins to move
			if (steps > 2 && (await tip.isVisible())) open++;
		}
		return open;
	};
	expect(await go(300, 800, 40)).toBe(0);
	await expect(tip).toBeVisible();
	const isLeftOf = async (x: number) => {
		const { x: left, width } = (await tip.boundingBox())!;
		return left + width <= box.x + x + 16 ? true : left >= box.x + x - 16 ? false : null;
	};
	expect(await isLeftOf(800)).toBe(true);
	await go(800, 300, 40);
	await expect(tip).toBeVisible();
	expect(await isLeftOf(300)).toBe(false);
	// Up from below, so the box stays below
	for (let up = 0; up < 60; up += 3) {
		await page.mouse.move(box.x + 500, y - up);
		await page.waitForTimeout(12);
	}
	await page.waitForTimeout(200);
	if (await tip.isVisible()) expect((await tip.boundingBox())!.y).toBeGreaterThan(y - 60);
});

test('The keyboard stays on a button that has nowhere further to go', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const button = (name: string) => section.getByRole('button', { name, exact: true });
	await button('Zoom in').focus();
	await page.keyboard.press('Enter');
	await settled(page);
	await button('Zoom out').focus();
	// It can lead over a year, or the time since May 2026
	for (let i = 0; i < 2; i++) {
		await page.keyboard.press('Enter');
		await settled(page);
	}
	await expect(button('Zoom out')).toBeDisabled();
	await expect(button('Zoom out')).toBeFocused();
	await button('Zoom in').focus();
	for (let i = 0; i < 16; i++) {
		await page.keyboard.press('Enter');
		await page.waitForTimeout(550);
	}
	await expect(button('Zoom in')).toBeDisabled();
	await expect(button('Zoom in')).toBeFocused();
	await expect(page.locator('#sky-title')).toHaveText(/^[12] plugins? arrived/);
});

test('Dates open down to a single day, and zooming out leads back the same way', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const title = page.locator('#sky-title');
	await section.getByRole('button', { name: 'Zoom in on 2023' }).click();
	await settled(page);
	await section.getByRole('button', { name: 'Zoom in on Aug' }).click();
	await expect(title).toHaveText(/^\d+ plugins arrived in August 2023$/);
	await settled(page);
	await section.getByRole('button', { name: /^Zoom in on Aug \d+$/ }).first().click();
	await expect(title).toHaveText(/^\d+ plugins? arrived on August \d+, 2023$/);
	await settled(page);
	const out = section.getByRole('button', { name: 'Zoom out', exact: true });
	for (const what of [/arrived in August 2023$/, /arrived in 2023$/, /arrived since May 2026$/]) {
		await out.click();
		await expect(title).toHaveText(what);
	}
});

test('A closer view follows the mouse, together with its dates, and opens no plugin', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	await section.getByRole('button', { name: 'Zoom in on 2024' }).click();
	await settled(page);
	const label = section.getByRole('button', { name: 'Zoom in on Aug', exact: true });
	const before = (await label.boundingBox())!;
	const box = (await page.getByTestId('sky').boundingBox())!;
	const from = { x: box.x + box.width * 0.4, y: box.y + box.height * 0.8 };
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move(from.x + 60, from.y, { steps: 4 });
	await page.mouse.move(from.x + 120, from.y + 40, { steps: 4 });
	// Held still, so that it doesn't slide on
	await page.waitForTimeout(150);
	expect((await label.boundingBox())!.x - before.x).toBeCloseTo(120, -1);
	await page.mouse.up();
	await expect(page.locator('#sky-title')).toHaveText(/arrived from .+, 2023 to .+, 2024$/);
	expect((await label.boundingBox())!.x - before.x).toBeCloseTo(120, -1);
	// The address names the days in view
	await expect(page).toHaveURL(/\/plugins\/chart\/sky\?at=2023-\d\d-\d\d,2024-\d\d-\d\d$/);
	// The dates can be pulled too, without opening one
	const now = (await label.boundingBox())!;
	await page.mouse.move(now.x + 8, now.y + 10);
	await page.mouse.down();
	await page.mouse.move(now.x - 92, now.y + 10, { steps: 5 });
	await page.waitForTimeout(150);
	await page.mouse.up();
	expect((await label.boundingBox())!.x - now.x).toBeCloseTo(-100, -1);
});

test.describe('On a phone', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
	test('a tap shows a plugin, and the whole box opens it', async ({ page }) => {
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const sky = page.getByTestId('sky');
		await sky.scrollIntoViewIfNeeded();
		const box = (await sky.boundingBox())!;
		const tip = page.getByTestId('chart-tip');
		await page.touchscreen.tap(box.x + 110, box.y + 60);
		await expect(tip).toContainText('Tap here to open its page');
		await expect(page).toHaveURL(/\/plugins$/);
		const link = tip.locator('a');
		const [whole, target] = [(await tip.boundingBox())!, (await link.boundingBox())!];
		expect(target.width).toBeCloseTo(whole.width, 0);
		expect(target.height).toBeCloseTo(whole.height, 0);
		const href = (await link.getAttribute('href'))!;
		await page.touchscreen.tap(whole.x + 20, whole.y + 12);
		await expect(page).toHaveURL(new RegExp(`${href}$`));
	});
});

test('With reduced motion the dots are in their new places at once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	await sectionOf(page).getByRole('button', { name: 'Category', exact: true }).click();
	await expect(page.locator('#sky-title')).toHaveText(/largest cluster/);
	// The names of the clusters only appear once nothing moves any more
	await expect(sectionOf(page).getByRole('button', { name: 'AI Assistance', exact: true })).toBeVisible({
		timeout: 400
	});
});

test('An arrangement whose data does not load leaves the picture as it was', async ({ page }) => {
	await page.route(/sky-more\.json/, (route) => route.abort());
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const arrange = sectionOf(page).getByRole('group', { name: 'Arrange the plugins by' });
	await arrange.getByRole('button', { name: 'GitHub stars' }).click();
	await expect(sectionOf(page).getByRole('alert')).toBeVisible();
	await expect(arrange.getByRole('button', { name: 'Arrival' })).toHaveAttribute('aria-pressed', 'true');
});

test('A closer view keeps its part when the measure or the size of the window changes', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const title = page.locator('#sky-title');
	const week = section.getByRole('button', { name: 'This week' });
	const total = section.getByRole('button', { name: 'Downloads in total' });
	await section.getByRole('button', { name: /^Zoom in on Since/ }).click();
	const arrived = await title.innerText();
	await week.click();
	await settled(page);
	// Some have no count this week, but they arrived all the same
	await expect(title).toHaveText(arrived);
	await total.click();
	await section.getByRole('button', { name: 'Category', exact: true }).click();
	await settled(page);
	await section.getByRole('button', { name: 'Backup & Sync', exact: true }).click();
	await expect(title).toHaveText(/^\d+ plugins have Backup & Sync/);
	await settled(page);
	const before = await title.innerText();
	// The middle of the picture still belongs to the same category
	const inTheMiddle = async () => {
		const sky = page.getByTestId('sky');
		const box = (await sky.boundingBox())!;
		const wide = page.viewportSize()!.width >= 1000;
		const y = box.y + (box.height - 14 + (wide ? 122 : 168)) / 2;
		await page.mouse.move(box.x + box.width / 2 - 3, y);
		await page.mouse.move(box.x + box.width / 2, y);
		await expect(page.getByTestId('chart-tip')).toContainText('Backup & Sync.');
		await page.mouse.move(0, 0);
	};
	await inTheMiddle();
	await week.click();
	await settled(page);
	await expect(title).toHaveText(before);
	await inTheMiddle();
	await page.setViewportSize({ width: 820, height: 1000 });
	await page.waitForTimeout(300);
	await inTheMiddle();
});

test('A window that changes its size during a glide leaves every dot inside', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	await sectionOf(page).getByRole('button', { name: 'Category', exact: true }).click();
	await page.waitForTimeout(400);
	await page.setViewportSize({ width: 900, height: 900 });
	await settled(page);
	const right = await page.locator('canvas').first().evaluate(() => {
		const canvas = document.querySelector<HTMLCanvasElement>('section[aria-labelledby=sky-title] canvas')!;
		const { data } = canvas.getContext('2d')!.getImageData(canvas.width - 6, 0, 6, canvas.height);
		return data.some((value) => value > 0);
	});
	expect(right).toBe(false);
});

test('A chosen category only offers years with plugins in it, and the keyboard keeps its place', async ({ page }) => {
	await page.goto('/plugins?category=ai-assistance', { waitUntil: 'networkidle' });
	const section = sectionOf(page);
	const first = section.getByRole('button', { name: /^Zoom in on/ }).first();
	await first.focus();
	await page.keyboard.press('Enter');
	const title = page.locator('#sky-title');
	await expect(title).toHaveText(/^[1-9][\d,]* AI Assistance plugins? arrived/);
	await expect(title).toBeFocused();
});

test('Relay has its name in every arrangement', async ({ page }) => {
	for (const size of [
		{ width: 1280, height: 900 },
		{ width: 390, height: 844 }
	]) {
		await page.setViewportSize(size);
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const section = sectionOf(page);
		const relay = section.locator('span.sky-name', { hasText: /^Relay$/ });
		await expect(relay).toHaveCount(1);
		const arrange = section.getByRole('group', { name: 'Arrange the plugins by' }).getByRole('button');
		for (let at = 1; at < 5; at++) {
			await arrange.nth(at).click();
			await expect(arrange.nth(at)).toHaveAttribute('aria-pressed', 'true');
			await settled(page);
			// On a phone, only the categories have their names there
			await expect(relay).toHaveCount(at === 1 && size.width < 600 ? 0 : 1);
		}
	}
	// A category without it doesn't name it
	await page.goto('/plugins?category=ai-assistance', { waitUntil: 'networkidle' });
	await expect(sectionOf(page).locator('span.sky-name', { hasText: /^Relay$/ })).toHaveCount(0);
});

test('The help beside the sky opens under the mouse, on a tap and from the keyboard, and stays on the screen', async ({ page }) => {
	for (const width of [1280, 390]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const button = sectionOf(page).getByRole('button', { name: 'About this chart' });
		const help = sectionOf(page).getByTestId('help');
		await expect(help).toBeHidden();
		await button.focus();
		await page.keyboard.press('Enter');
		await expect(help).toContainText('Downloads include updates');
		const { x, width: wide } = (await help.boundingBox())!;
		expect(x).toBeGreaterThanOrEqual(0);
		expect(x + wide).toBeLessThanOrEqual(width);
		await page.keyboard.press('Escape');
		await expect(help).toBeHidden();
		await button.dispatchEvent('click');
		await expect(help).toBeVisible();
		await page.getByRole('heading', { level: 1 }).click();
		await expect(help).toBeHidden();
		await button.hover();
		await expect(help).toBeVisible();
	}
});
