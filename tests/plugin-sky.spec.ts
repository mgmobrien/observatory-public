import { expect, test, type Page } from '@playwright/test';
import type { SkyMore } from '../src/lib/downloads/sky';
import {
	across,
	arrivalSpans,
	clusters,
	FULL,
	isFull,
	joinYears,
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
	const wide = arrivalSpans(arrivals, FULL);
	expect(wide.map(({ what }) => what)).toEqual([
		'arrived in 2025',
		'arrived in 2026 before May 12',
		'arrived since May 12, 2026'
	]);
	const inYear = { ...FULL, x0: wide[0].x0, x1: wide[0].x1 };
	const months = arrivalSpans(arrivals, inYear);
	expect(months[0].what).toBe('arrived in January 2025');
	const days = arrivalSpans(arrivals, { ...FULL, x0: months[0].x0, x1: months[0].x1 });
	expect(days[0]).toMatchObject({ label: 'Jan 3', plain: true });
	// Before the names have loaded, only the years are known
	expect(arrivalSpans({ ...arrivals, arrived: null }, inYear)).toEqual(wide);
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
		joinYears(arrivalSpans(arrivals, FULL), (x) => x * width, (label) => label.length * 6.6 + 8);
	expect(labelsAt(1000).map(({ label }) => label)).toEqual(['2020–22', '2025–26', 'Since May 12, 2026']);
	// Parts that begin later, and ones that were joined twice, say so
	expect(labelsAt(1000)[1].what).toBe('arrived from 2025 on, but before May 12, 2026');
	for (let width = 150; width < 1500; width += 10)
		for (const { what } of labelsAt(width)) expect(what).not.toMatch(/(\b2026).*\1/);
	const [phone, green] = labelsAt(200);
	expect([phone.label, phone.what]).toEqual(['2020–26', 'arrived before May 12, 2026']);
	expect(phone.x1).toBe(green.x0);
});

test('Zooming keeps the point under the pointer and never leaves the picture', () => {
	const near = zoomed(FULL, 0.5, 0.25, 0.5);
	expect(near.x0 + 0.25 * (near.x1 - near.x0)).toBeCloseTo(0.25, 5);
	expect(isFull(zoomed(near, 10, 0.9, 0.1))).toBe(true);
	expect(zoomed(FULL, 0.5, 1, 1)).toMatchObject({ x1: 1, y1: 1 });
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
	await section.getByRole('button', { name: 'Zoom out' }).click();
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
	await expect(page.locator('#sky-title')).toHaveText(/^[\d,]+ plugins in this part of the sky$/);
	await expect(page).toHaveURL(/\/plugins$/);
});

test('Zooming out counts every plugin that comes back', async ({ page }) => {
	await page.goto('/plugins', { waitUntil: 'networkidle' });
	const sky = page.getByTestId('sky');
	const title = page.locator('#sky-title');
	const draw = async (left: number, high: number, right: number, low: number) => {
		await settled(page);
		await sky.scrollIntoViewIfNeeded();
		const box = (await sky.boundingBox())!;
		await page.mouse.move(box.x + left * box.width, box.y + high * box.height);
		await page.mouse.down();
		await page.mouse.move(box.x + right * box.width, box.y + low * box.height, { steps: 4 });
		await page.mouse.up();
		await expect(title).toContainText('in this part of the sky');
	};
	await draw(0.1, 0.4, 0.6, 0.95);
	const first = await title.innerText();
	await draw(0.3, 0.6, 0.6, 0.9);
	await expect(title).not.toHaveText(first);
	await settled(page);
	await page.getByRole('button', { name: 'Zoom out' }).click();
	await expect(title).toHaveText(first);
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

test('Relay has its name in every arrangement, and the page says why', async ({ page }) => {
	for (const size of [
		{ width: 1280, height: 900 },
		{ width: 390, height: 844 }
	]) {
		await page.setViewportSize(size);
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const section = sectionOf(page);
		const relay = section.locator('span.sky-name', { hasText: /^Relay$/ });
		await expect(relay).toHaveCount(1);
		await expect(section.getByRole('link', { name: 'we make it' })).toBeVisible();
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
