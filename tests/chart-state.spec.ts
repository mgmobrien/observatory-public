import { expect, test, type Page } from '@playwright/test';
import { KNOWN } from './listed';

// What a reader changes on a chart is in the page's address at once, and that address, its link
// picture and the embed all show the same. See "How it fits together" in docs/sharing.md.

const PAGES = [
	'/chart/explorer',
	'/chart/use',
	'/this-week/chart/movers',
	'/this-week/chart/trends',
	'/leaders/chart/trends',
	'/leaders/chart/replay',
	'/categories/chart/map',
	'/categories/chart/growth',
	'/makers/chart/map',
	'/new/chart/newcomers',
	'/new/chart/weeks',
	'/boom/chart/projects',
	'/boom/chart/queue',
	'/plugins/dataview/chart/downloads',
	'/plugins/dataview/chart/versions',
	'/plugins/dataview/chart/compare',
	'/plugins/dataview/chart/together',
	`/plugins/${KNOWN.id}/chart/map`,
	'/makers/zsviczian/chart/timeline',
	'/makers/zsviczian/chart/compare',
	'/categories/ai-assistance/chart/trends',
	'/categories/ai-assistance/chart/apart',
	'/categories/ai-assistance/chart/replay',
	'/categories/ai-assistance/ai-chat/chart/bands',
	'/plugins/chart/sky'
];

/** Every switch of a chart with its state, and the name of what is switched off in its key */
const read = (page: Page) =>
	page
		.locator('.shared-chart')
		.first()
		.evaluate((chart) =>
			[...chart.querySelectorAll<HTMLElement>('button[aria-pressed], select, input[type="range"]')].map(
				(one) =>
					`${one.textContent!.trim().slice(0, 40)}: ${one.getAttribute('aria-pressed') ?? (one as HTMLInputElement).value}`
			)
		);

for (const start of PAGES) {
	test(`${start} keeps every change in the address`, async ({ page, request }) => {
		test.slow();
		const errors: string[] = [];
		page.on('pageerror', ({ message }) => errors.push(message));
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(start, { waitUntil: 'networkidle' });
		const chart = page.locator('.shared-chart').first();
		// A link that was only opened stays as it is
		await expect(page).toHaveURL(start);

		const groups = chart.locator('[role="group"]');
		for (let i = 0; i < (await groups.count()); i++) {
			const other = groups.nth(i).locator('button[aria-pressed="false"]:visible').last();
			if (!(await other.count())) continue;
			await other.click();
			// Some of them fetch their numbers first
			await page.waitForTimeout(700);
		}
		const names = chart.locator('[data-testid="chart-key"] button[aria-pressed="true"]');
		if ((await names.count()) > 1) await names.last().click();

		await expect(page).toHaveURL(/\/chart\/[a-z]+\?/);
		await page.waitForTimeout(700);
		const changed = await read(page);
		const { pathname, search } = new URL(page.url());
		expect(pathname).toBe(start);

		await page.goto(pathname + search, { waitUntil: 'networkidle' });
		await expect.poll(() => read(page)).toEqual(changed);
		await expect(page).toHaveURL(pathname + search);

		// The embed and the link picture are drawn from it, and differ from the ones without a change
		const embedded = async (query: string) => {
			const response = await request.get(`/embed${pathname}${query}`);
			expect(response.status()).toBe(200);
			return (await response.text()).match(/<svg[\s\S]*<\/svg>/)![0];
		};
		expect(await embedded(search)).not.toBe(await embedded(''));
		const og = (query: string) => `/og${pathname.startsWith('/chart/') ? '/home' : ''}${pathname}.png${query}`;
		// One after the other: the server can hang up on a waiting request while it draws
		const picture = await request.get(og(search));
		const usual = await request.get(og(''));
		expect(picture.status()).toBe(200);
		expect((await picture.body()).equals(await usual.body())).toBe(false);
		expect(errors).toEqual([]);
	});
}

test('Back to how the page opened, the address is the page again', async ({ page }) => {
	await page.goto('/plugins/dataview', { waitUntil: 'networkidle' });
	const chart = page.locator('section, figure, [data-chart]').filter({ has: page.locator('[data-share="downloads"]') }).last();
	await chart.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(page).toHaveURL('/plugins/dataview/chart/downloads?period=month');
	await chart.getByRole('button', { name: 'Year', exact: true }).click();
	await expect(page).toHaveURL('/plugins/dataview');
});

test('"Share or embed" starts from what was changed', async ({ page }) => {
	await page.goto('/leaders/chart/trends?period=month&hide=dataview', { waitUntil: 'networkidle' });
	const chart = page.locator('.shared-chart').first();
	await chart.getByRole('button', { name: /^Share or embed/ }).click();
	const text = await page.locator('[role="dialog"]').first().evaluate((panel) => panel.innerHTML);
	expect(text).toContain('/chart/trends.png?period=month&amp;hide=dataview');
});

test('A closer view of the star chart comes back, and is named in the embed', async ({ page, request }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/plugins/chart/sky', { waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Category', exact: true }).click();
	await page.getByRole('button', { name: 'AI Assistance', exact: true }).click();
	await expect(page).toHaveURL('/plugins/chart/sky?view=category&at=ai-assistance');
	const title = await page.locator('#sky-title').innerText();
	expect(title).toMatch(/^[\d,]+ plugins have AI Assistance as their main category$/);
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.locator('#sky-title')).toHaveText(title);
	expect(await (await request.get('/embed/plugins/chart/sky?view=category&at=ai-assistance')).text()).toContain(title);
});

test('Words from a link that no chart knows change nothing', async ({ request }) => {
	for (const path of ['/leaders/chart/trends', '/plugins/chart/sky', '/plugins/dataview/chart/versions', '/leaders/chart/replay']) {
		const odd = '?view=nonsense&measure=nonsense&hide=nonsense&at=nonsense&period=nonsense';
		const with_ = await request.get(`/embed${path}${odd}`);
		const without = await request.get(`/embed${path}`);
		expect(with_.status(), path).toBe(200);
		const title = async (response: typeof with_) => (await response.text()).match(/<title>([^<]*)/)?.[1];
		expect(await title(with_), path).toBe(await title(without));
	}
});

test('A changed chart still counts as a visit to its page', async ({ page }) => {
	const sent: { n: string; u: string }[] = [];
	// Plausible ignores localhost and automated browsers unless told otherwise
	await page.addInitScript(() => {
		Object.assign(window, { __plausible: true });
	});
	await page.route('https://plausible.io/api/event', (route) => {
		sent.push(JSON.parse(route.request().postData()!));
		return route.fulfill({ status: 202 });
	});
	await page.route(/\/plugins\/dataview(\/chart\/downloads)?$/, async (route) => {
		const response = await route.fetch();
		const body = (await response.text()).replace('plausible.init({', 'plausible.init({ captureOnLocalhost: true,');
		await route.fulfill({ response, body });
	});
	const report = async (name: string) => {
		await page.evaluate((name) => (window as unknown as { plausible: (name: string) => void }).plausible(name), name);
		await expect.poll(() => sent.some(({ n }) => n === name)).toBe(true);
		return new URL(sent.find(({ n }) => n === name)!.u).pathname;
	};
	await page.goto('/plugins/dataview', { waitUntil: 'networkidle' });
	const chart = page.locator('section, figure, [data-chart]').filter({ has: page.locator('[data-share="downloads"]') }).last();
	await chart.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(page).toHaveURL('/plugins/dataview/chart/downloads?period=month');
	expect(await report('Changed')).toBe('/plugins/dataview');
	expect(sent.filter(({ n }) => n === 'pageview')).toHaveLength(1);

	await page.goto('/plugins/dataview/chart/downloads', { waitUntil: 'networkidle' });
	expect(await report('Straight there')).toBe('/plugins/dataview/chart/downloads');
});
