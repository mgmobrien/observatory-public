import { expect, test, type Page } from '@playwright/test';
import { firstListed, justListed } from './listed';
import { chartPath, chartsOn, pagePath, picturePath, readChoice } from '../src/lib/share';

const tag = (html: string, name: string) =>
	[...html.matchAll(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`, 'g'))].map(([, value]) =>
		value.replace(/&amp;/g, '&')
	);
/** The picture is drawn by the server under test, not by the live site */
const local = (address: string) => address.replace('https://observatory.md', '');

const PAGES = [
	'/',
	'/this-week',
	'/leaders',
	'/plugins',
	'/plugins/dataview',
	'/plugins/dataview/changes',
	'/categories',
	'/categories/ai-assistance',
	'/categories/ai-assistance/all',
	'/categories/ai-assistance/ai-chat',
	'/makers',
	'/makers/zsviczian',
	'/new',
	'/unlisted',
	'/updates',
	'/following',
	'/themes',
	'/themes/pink',
	'/themes/minimal',
	'/boom',
	'/departed',
	'/guides',
	'/guides/sync',
	'/guides/falling-downloads',
	'/loadouts',
	'/loadouts/andrej-karpathy',
	'/loadouts/vaults/research-vault',
	'/requests',
	'/take-ownership',
	'/how-we-make-this',
	'/data',
	'/privacy'
];

/** Every chart that has a link of its own, with an example page */
const CHART_LINKS = [
	'/',
	'/this-week',
	'/leaders',
	'/plugins',
	'/categories',
	'/makers',
	'/new',
	'/unlisted',
	'/updates',
	'/departed',
	'/themes',
	'/boom',
	'/guides/falling-downloads',
	`/plugins/${firstListed('tag-wrangler', 'table-editor-obsidian')}`,
	'/makers/zsviczian',
	'/categories/ai-assistance',
	'/categories/search-discovery/text-search'
].flatMap((page) => chartsOn(page).map((chart) => ({ page, chart })));

test('Addresses of charts and pictures', () => {
	expect(chartPath('/', 'explorer')).toBe('/chart/explorer');
	expect(chartPath('/plugins/dataview', 'compare', { period: 'year', view: 'rank' })).toBe(
		'/plugins/dataview/chart/compare?view=rank&period=year'
	);
	expect(picturePath('/', 'explorer')).toBe('/og/home/chart/explorer.png');
	expect(picturePath('/', undefined, {}, 'abc')).toBe('/og/home.png?v=abc');
	expect(pagePath('/plugins/dataview/chart/compare')).toBe('/plugins/dataview');
	expect(pagePath('/chart/explorer')).toBe('/');
	// Not a chart of that page, and a page that only looks like one
	expect(pagePath('/plugins/dataview/chart/nonsense')).toBe('/plugins/dataview/chart/nonsense');
	expect(pagePath('/plugins/chart')).toBe('/plugins/chart');
	expect(readChoice(new URLSearchParams('period=year&view=<b>&other=1&with=a,b.c'))).toEqual({
		period: 'year',
		with: 'a,b.c'
	});
});

test.describe('Every page has one preview, with a picture of its own', () => {
	for (const path of PAGES) {
		test(path, async ({ request }) => {
			const html = await (await request.get(path)).text();
			for (const name of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card'])
				expect(tag(html, name), name).toHaveLength(1);
			expect(tag(html, 'og:url')[0]).toBe(`https://observatory.md${path === '/' ? '' : path}`);
			const [image] = tag(html, 'og:image');
			expect(image).toContain('/og/');
			const picture = await request.get(local(image));
			expect(picture.status()).toBe(200);
			expect(picture.headers()['content-type']).toBe('image/png');
			// A picture without words or a chart is a few kilobytes
			expect((await picture.body()).length).toBeGreaterThan(40_000);
		});
	}
});

test('One ready-made picture can stand in for all the drawn ones', async ({ request }) => {
	const picture = await request.get('/link-picture.png');
	expect(picture.status()).toBe(200);
	expect(picture.headers()['content-type']).toBe('image/png');
});

test.describe('A link to a chart shows that chart', () => {
	for (const { page, chart } of CHART_LINKS) {
		test(`${page} ${chart}`, async ({ request }) => {
			const path = chartPath(page, chart);
			const response = await request.get(path);
			expect(response.status()).toBe(200);
			const html = await response.text();
			expect(tag(html, 'og:url')).toEqual([`https://observatory.md${path}`]);
			expect(tag(html, 'og:image')).toHaveLength(1);
			const [image] = tag(html, 'og:image');
			expect(image).toContain(`/chart/${chart}.png`);
			const picture = await request.get(local(image));
			expect(picture.status()).toBe(200);
			expect((await picture.body()).length).toBeGreaterThan(40_000);
			// Search engines still see one page
			expect(html).toContain(`<link rel="canonical" href="https://observatory.md${page === '/' ? '' : page}"`);
		});
	}
});

test('A plugin that was only just listed has its pictures, before there is anything to chart', async ({ request }) => {
	for (const id of justListed())
		for (const part of ['', '/changes', '/chart/downloads', '/chart/versions', '/chart/compare']) {
			const picture = await request.get(`/og/plugins/${id}${part}.png`);
			expect(picture.status(), `${id}${part}`).toBe(200);
			expect((await request.get(`/plugins/${id}${part}`)).status(), `${id}${part}`).toBe(200);
		}
});

test('Unknown charts lead to the page, and unknown pages have no picture', async ({ request }) => {
	const response = await request.get('/plugins/dataview/chart/nonsense', { maxRedirects: 0 });
	expect(response.status()).toBe(307);
	expect(response.headers().location).toBe('/plugins/dataview');
	// Never to another site
	for (const path of ['//example.com/chart/x', '/%2Fexample.com/chart/x']) {
		const away = await request.get(`${new URL(response.url()).origin}${path}`, { maxRedirects: 0 });
		expect(away.headers().location, path).toBe('/example.com');
	}
	for (const path of [
		'/og/nonsense.png',
		'/og/plugins/no-such-plugin.png',
		'/og/plugins/dataview/chart/x.png',
		'/og/home'
	])
		expect((await request.get(path)).status(), path).toBe(404);
});

/** Whether the chart that a link names starts near the top of the screen */
async function expectInView(page: Page, chart: string) {
	const share = page.locator(`[data-share="${chart}"]`).first();
	await expect(share).toBeInViewport();
	const top = () =>
		share.evaluate((node) => node.closest('[data-chart], section, figure')!.getBoundingClientRect().top);
	await expect.poll(top).toBeLessThan(page.viewportSize()!.height * 0.6);
}

test.describe('A link opens the page at the chart', () => {
	for (const { page: path, chart } of CHART_LINKS) {
		test(`${path} ${chart}`, async ({ page }) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			await page.goto(chartPath(path, chart));
			await expectInView(page, chart);
			expect(errors).toEqual([]);
			// The rest of the page knows where it is
			if (path !== '/') await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toBeVisible();
		});
	}
});

test('A link keeps the period, the view and the plugins that were picked', async ({ page }) => {
	await page.goto('/leaders/chart/trends?period=quarter');
	await expect(page.locator('#trends-title').locator('xpath=../following-sibling::p')).toContainText(
		'in the last 3 months'
	);

	await page.goto('/chart/explorer?view=growing&period=year&category=ai-assistance');
	await expect(page.locator('#explorer-title')).toContainText(/AI Assistance/i);
	await expect(page.getByRole('button', { name: 'Fastest growing' })).toHaveAttribute('aria-pressed', 'true');

	await page.goto('/plugins/dataview/chart/compare?view=rank&with=omnisearch,templater-obsidian');
	const key = page.getByTestId('compare-key');
	await expect(key).toContainText('Omnisearch');
	await expect(key).toContainText('Templater');
	await expect(key.locator('li')).toHaveCount(4);
});

test('The share menu copies a link to the chart as it is', async ({ page, context, browserName }) => {
	test.skip(browserName !== 'chromium');
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/plugins/dataview');
	const share = page.locator('[data-share="downloads"]');
	await page.waitForLoadState('networkidle');
	await share.getByRole('button', { name: 'Share or embed this chart' }).click();
	const menu = page.getByRole('dialog', { name: 'Share or embed this chart' });
	await expect(menu.getByRole('img')).toHaveAttribute(
		'src',
		/^\/og\/plugins\/dataview\/chart\/downloads\.png\?period=year&v=/
	);
	await menu.getByRole('button', { name: 'Copy link' }).click();
	await expect(menu.getByRole('button', { name: 'Copied' })).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		'https://observatory.md/plugins/dataview/chart/downloads?period=year'
	);
	await expect(menu.getByRole('link', { name: 'Bluesky' })).toHaveAttribute(
		'href',
		/chart%2Fdownloads%3Fperiod%3Dyear/
	);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('The page of followed plugins has no share button, because its list is private', async ({ page }) => {
	await page.goto('/following');
	await expect(page.locator('[data-share]')).toHaveCount(0);
});
