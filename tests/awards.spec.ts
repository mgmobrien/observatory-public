import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { AWARD_JOBS } from '../src/lib/award-jobs';
import { downloadsIn, finishedMonths, judge, type AwardMonth, winnerTitle, type Contender } from '../src/lib/awards';
import { BADGE_LOOKS } from '../src/lib/badges/badge';
import { OUR_PLUGINS } from '../src/lib/our-plugins';
import { toDate, toDay } from '../src/lib/downloads/series';

const DIR = 'src/lib/data/observatory-derived/awards';
const months: AwardMonth[] = fs
	.readdirSync(DIR)
	.map((file) => JSON.parse(fs.readFileSync(`${DIR}/${file}`, 'utf-8')));
const [saved] = months;
const award = saved.awards.find(({ id }) => id === 'bases-lists')!;
const [winner] = award.places;

/** Totals that grow by the same number each day */
const steady = (from: string, to: string, perDay: number) =>
	Array.from({ length: toDay(to) - toDay(from) + 1 }, (_, i) => ({
		date: toDate(toDay(from) + i),
		count: 1000 + perDay * i
	}));

test('a month counts from its first day through its last', () => {
	expect(downloadsIn(steady('2026-09-01', '2026-12-06', 100), '2026-11')).toBe(3000);
	expect(downloadsIn(steady('2026-09-01', '2026-11-20', 100), '2026-11')).toBeNull();
	expect(downloadsIn(steady('2026-12-01', '2026-12-06', 100), '2026-11')).toBeNull();
});

test('a total that Obsidian restores in one day wins nothing', () => {
	const points = steady('2026-09-01', '2026-12-06', 100).map(({ date, count }) => ({
		date,
		count: date >= '2026-11-15' ? count + 200_000 : count
	}));
	// The day of the jump is left out with it
	expect(downloadsIn(points, '2026-11')).toBe(2900);
});

test('downloads from before a gap never count towards the month after it', () => {
	const points = steady('2026-09-01', '2026-12-06', 100).filter(({ date }) => date < '2026-10-10' || date > '2026-11-04');
	// From the first count of the month, on the 5th
	expect(downloadsIn(points, '2026-11')).toBe(2500);
});

test('awards wait until a month is settled', () => {
	expect(finishedMonths('2026-12-04')).toEqual([]);
	expect(finishedMonths('2026-12-05')).toEqual(['2026-11']);
	expect(finishedMonths('2027-02-10')).toEqual(['2026-11', '2026-12', '2027-01']);
});

test('small fields and small winners get no award', () => {
	const field = (count: number, perDay: number): Contender[] =>
		Array.from({ length: count }, (_, i) => ({
			id: `plugin-${i}`,
			name: `Plugin ${i}`,
			fields: ['field'],
			points: steady('2026-10-01', '2026-12-06', i ? 1 : perDay)
		}));
	const awards = (contenders: Contender[]) =>
		judge('2026-11', '2026-12-06', [{ id: 'field', name: 'Field', job: 'testing' }], contenders).awards;
	expect(awards(field(19, 100))).toEqual([]);
	expect(awards(field(20, 16))).toEqual([]);
	expect(awards(field(20, 17))[0].places[0]).toEqual({ id: 'plugin-0', name: 'Plugin 0', downloads: 510 });
});

test('every saved award keeps to the rule', () => {
	for (const { month, rule, awards } of months) {
		expect(new Set(awards.map(({ id }) => id)).size, month).toBe(awards.length);
		for (const { id, plugins, places, downloads } of awards) {
			expect(plugins, id).toBeGreaterThanOrEqual(rule.plugins);
			expect(places[0].downloads, id).toBeGreaterThanOrEqual(rule.downloads);
			expect(downloads, id).toEqual([...downloads].sort((a, b) => b - a));
			expect(downloads.slice(0, places.length), id).toEqual(places.map((place) => place.downloads));
		}
	}
});

test('every category and subcategory has its own short words for the badge', () => {
	const read = (name: string) =>
		JSON.parse(fs.readFileSync(`src/lib/data/observatory-derived/categories/${name}.json`, 'utf-8'));
	const ids = [...read('categories').categories, ...read('subcategories')].map(({ id }) => id);
	expect(ids.filter((id) => !AWARD_JOBS[id])).toEqual([]);
	const jobs = Object.values(AWARD_JOBS);
	expect(new Set(jobs).size).toBe(jobs.length);
	// Longer ones make the badge hard to read at a glance
	expect(jobs.filter((job) => job.length > 26)).toEqual([]);
	for (const { month, awards } of months) for (const { id, job } of awards) expect(job, `${month} ${id}`).toBeTruthy();
});

test('every award has a page and every badge', async ({ request }) => {
	test.setTimeout(120_000);
	const get = async (path: string) => {
		const response = await request.get(path);
		expect(response.status(), path).toBe(200);
		return response.text();
	};
	for (const { month, awards } of months) {
		await get(`/awards/${month}`);
		for (const { id, places } of awards) {
			const badge = `/badge/${places[0].id}/${month}-${id}.svg`;
			const [, ...drawn] = await Promise.all([
				get(`/awards/${month}/${id}`),
				...BADGE_LOOKS.map((look) => get(`${badge}?look=${look}&theme=light`))
			]);
			for (const svg of drawn) {
				expect(svg, badge).toMatch(/^<svg /);
				// Its words have to be shapes, because it can't load our fonts
				expect(svg, badge).not.toContain('<text');
				expect(svg, badge).not.toContain('NaN');
				expect(svg.length, badge).toBeLessThan(60_000);
			}
		}
	}
});

test('a badge is only for the winner', async ({ request }) => {
	const second = award.places[1].id;
	expect((await request.get(`/badge/${second}/${saved.month}-${award.id}.svg`)).status()).toBe(404);
	expect((await request.get(`/badge/${winner.id}/2020-01-${award.id}.svg`)).status()).toBe(404);
	expect((await request.get(`/badge/${winner.id}/nonsense.svg`)).status()).toBe(404);
});

test('a badge is copied with a link to its award', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto(`/awards/${saved.month}/${award.id}`, { waitUntil: 'networkidle' });
	const copy = page.getByRole('button', { name: 'Copy code' });
	// People who come to see the award see no choices, and nothing else on the page to share
	await expect(copy).toBeHidden();
	await expect(page.getByRole('button', { name: /share/i })).toHaveCount(1);
	await page.getByRole('button', { name: 'Share badge' }).click();
	const copied = async () => {
		await copy.click();
		await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
		return page.evaluate(() => navigator.clipboard.readText());
	};
	expect(await copied()).toMatch(/^<p align="center"><a .*<picture>.*look=laurel.*<\/p>$/);
	await page.getByRole('button', { name: 'Black', exact: true }).click();
	await page.getByRole('button', { name: 'Small', exact: true }).click();
	const small = (choice: string) =>
		`<a href="https://observatory.md/awards/${saved.month}/${award.id}"><img alt="${winnerTitle(award, saved.month)}" src="https://observatory.md/badge/${winner.id}/${saved.month}-${award.id}.svg?look=slim&${choice}"></a>`;
	expect(await copied()).toBe(small('theme=light'));
	await page.getByLabel('Any color').fill('#c2410c');
	const shown = page.getByTestId('badge').getByRole('img');
	await expect(shown).toHaveAttribute('src', /color=c2410c$/);
	expect(await copied()).toBe(small('color=c2410c'));
	await expect(shown).toHaveJSProperty('complete', true);
	expect(await shown.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(100);
});

test('a badge comes in any color, and a wrong one gives the usual badge', async ({ request }) => {
	const badge = async (query: string) =>
		(await request.get(`/badge/${winner.id}/${saved.month}-${award.id}.svg?${query}`)).text();
	for (const look of ['laurel', 'slim']) {
		const colored = await badge(`look=${look}&color=C2410C`);
		expect(colored).toContain('#c2410c');
		expect(colored).not.toMatch(/#(000000|ffffff)/);
		const usual = await badge(`look=${look}&theme=light`);
		for (const wrong of ['red', '%22%3E%3Cscript%3E', 'c2410', ''])
			expect(await badge(`look=${look}&theme=light&color=${wrong}`)).toBe(usual);
	}
});

test('a link to the badge opens its choices', async ({ page }) => {
	await page.goto(`/awards/${saved.month}/${award.id}#badge`);
	await expect(page.getByRole('button', { name: 'Copy code' })).toBeVisible();
});

test('a badge can be saved as a transparent picture', async ({ page }) => {
	await page.goto(`/awards/${saved.month}/${award.id}`, { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Share badge' }).click();
	await page.getByRole('button', { name: 'White', exact: true }).click();
	const [file] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Save picture' }).click()
	]);
	expect(file.suggestedFilename()).toBe(`${winner.id}-${saved.month}-${award.id}-laurel-white.png`);
	const png = fs.readFileSync(await file.path());
	expect(png.subarray(1, 4).toString()).toBe('PNG');
	const { width, clear } = await page.evaluate(async (data) => {
		const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
		const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
		canvas.drawImage(image, 0, 0);
		return { width: image.width, clear: canvas.getImageData(0, 0, 1, 1).data[3] === 0 };
	}, png.toString('base64'));
	expect(width).toBeGreaterThan(1000);
	expect(clear).toBe(true);
});

test("a winner's own page leads to its awards", async ({ page }) => {
	await page.goto(`/plugins/${winner.id}`);
	await page.getByTestId('plugin-awards').getByRole('link').first().click();
	await expect(page).toHaveURL(/\/awards\/20\d\d-\d\d\/[\w-]+$/);
	await expect(page.getByRole('heading', { level: 1 })).toContainText(winner.name);
});

test("our own plugins' awards say who makes them", async ({ page }) => {
	const ours = saved.awards.find(({ places }) => OUR_PLUGINS.includes(places[0].id))!;
	await page.goto(`/awards/${saved.month}/${ours.id}`);
	await expect(page.locator('header').getByText('makes Observatory and also')).toBeVisible();
});

test('the page ranks the plugins and names the winner in the badge', async ({ page }) => {
	await page.goto(`/awards/${saved.month}/${award.id}`);
	const rows = page.getByRole('region', { name: /most downloaded in/ }).getByRole('listitem');
	await expect(rows).toHaveCount(award.places.length);
	await expect(rows.first()).toContainText(winner.name);
	await expect(page.getByTestId('badge').getByRole('img', { name: `${winner.name}: ` })).toHaveCount(1);
});

test('a field without an award leads to its month', async ({ page }) => {
	await page.goto(`/awards/${saved.month}/no-such-field`);
	await expect(page).toHaveURL(`/awards/${saved.month}`);
});
