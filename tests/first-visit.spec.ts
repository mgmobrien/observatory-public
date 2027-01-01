import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { slimStyles } from '../src/lib/server/page-styles';
import { KNOWN } from './listed';

const BUILT_AHEAD = [
	'index',
	'categories',
	'categories/ai-assistance',
	'data',
	'following',
	'guides',
	'leaders',
	'loadouts',
	'loadouts/vaults/research-vault',
	'privacy',
	'requests',
	'this-week',
	'updates'
];

test.describe('First visits', () => {
	test('Main pages are built ahead of time', () => {
		for (const page of BUILT_AHEAD) {
			const file = `.svelte-kit/output/prerendered/pages/${page}.html`;
			expect(fs.existsSync(file), file).toBe(true);
		}
	});

	test('Pages can be drawn without waiting for a style sheet', async ({ request }) => {
		for (const path of ['/', '/plugins', '/plugins/dataview', '/themes/minimal']) {
			const html = await (await request.get(path)).text();
			const sheets = html.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? [];
			// The complete styles come later, without holding anything up
			expect(sheets.length, path).toBeGreaterThan(0);
			expect(sheets.filter((link) => !link.includes('media="print"')), path).toEqual([]);
			expect(html.indexOf('rel="stylesheet"'), path).toBeGreaterThan(html.indexOf('</style>'));
			const [, styles] = html.match(/<style>(.*?)<\/style>/s) ?? [];
			expect(styles, path).toContain('.container{');
			expect(styles.length, path).toBeLessThan(50_000);
		}
	});

	test('A page looks the same before and after its complete styles arrive', async ({ browser }) => {
		for (const path of ['/', '/plugins/dataview', '/themes/minimal', '/makers', '/plugins/dataview/changes'])
			for (const width of [390, 1280]) {
				// Without scripts, only the styles can change something
				const context = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: false });
				const page = await context.newPage();
				await page.goto(path);
				const looks = () =>
					page.evaluate(() =>
						[...document.querySelectorAll('body *')].map((element) => {
							const { x, y, width, height } = element.getBoundingClientRect();
							const { color, backgroundColor, display, fontSize, fontWeight, borderTopWidth, opacity } = getComputedStyle(element);
							return [element.tagName, x, y, width, height, color, backgroundColor, display, fontSize, fontWeight, borderTopWidth, opacity].join(' ');
						})
					);
				/** The browser first guesses the height of long lists, and draws what is on screen a moment later */
				const settledLooks = async () => {
					let last = await looks();
					for (let same = 0; same < 3; ) {
						await page.waitForTimeout(50);
						const now = await looks();
						same = now.join() === last.join() ? same + 1 : 0;
						last = now;
					}
					return last;
				};
				await page.evaluate(() => document.fonts.ready);
				const before = await settledLooks();
				await page.evaluate(async () => {
					const sheets = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')];
					for (const sheet of sheets) sheet.media = 'all';
					while (sheets.some(({ sheet }) => !sheet)) await new Promise((resolve) => setTimeout(resolve, 20));
				});
				const after = await settledLooks();
				expect(after.filter((look, i) => look !== before[i]).slice(0, 3), `${path} at ${width}`).toEqual([]);
				await context.close();
			}
	});

	test('A chart or share window that fails to load can be loaded again', async ({ page }) => {
		await page.goto('/plugins/dataview');
		await page.waitForLoadState('networkidle');
		await page.route('**/_app/immutable/**', (route) => route.abort());
		await page.locator('[data-share="page"] button').click();
		await expect(page.getByRole('alert')).toContainText("didn't load");
		await page.keyboard.press('Escape');
		await page.getByRole('button', { name: 'Versions', exact: true }).click();
		await expect(page.locator('#versions').getByRole('alert')).toContainText("didn't load");
		await page.unroute('**/_app/immutable/**');
		await page.locator('#versions').getByRole('button', { name: 'Reload the page' }).click();
		await expect(page.locator('#versions li').first()).toBeVisible();
	});

	test('Nothing typed is lost while the search box loads', async ({ page }) => {
		await page.route('**/_app/immutable/**/*.js', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 300));
			await route.continue().catch(() => {});
		});
		const box = page.getByRole('dialog').getByRole('combobox');
		const button = page.getByRole('banner').getByRole('button', { name: 'Search or ask' });
		const ways = [() => page.keyboard.press('Control+k'), () => button.click()];

		for (const open of ways) {
			await page.goto('/privacy', { waitUntil: 'networkidle' });
			await open();
			await page.keyboard.type('datax', { delay: 60 });
			await page.keyboard.press('Backspace');
			await page.keyboard.type('view tasks calendar', { delay: 60 });
			await expect(box).toHaveValue('dataview tasks calendar');
			await expect(box).toBeFocused();

			// Once loaded it opens at once, empty
			await page.keyboard.press('Escape');
			await expect(box).toHaveCount(0);
			await open();
			await page.keyboard.type('kanban');
			await expect(box).toHaveValue('kanban');
		}

		await page.goto('/privacy', { waitUntil: 'networkidle' });
		await page.keyboard.press('Control+k');
		await page.keyboard.type('da');
		await page.keyboard.press('Escape');
		await page.waitForLoadState('networkidle');
		await page.waitForTimeout(1500);
		await expect(box).toHaveCount(0);
	});

	test('Without the search box, the plugin list opens with the words, and no server sees them in an address', async ({ page }) => {
		// Only the script that holds the box fails, as after a new release
		await page.route('**/_app/immutable/**/*.js', async (route) => {
			const response = await route.fetch();
			const isBox = (await response.text()).includes('header-search');
			await (isBox ? route.abort() : route.fulfill({ response }));
		});
		const word = KNOWN.name.toLowerCase();
		const asked: string[] = [];
		page.on('request', (request) => asked.push(request.url(), request.headers().referer ?? ''));

		for (const path of ['/privacy', '/plugins', '/plugins?category=appearance', '/plugins#search=calendar']) {
			await page.goto(path, { waitUntil: 'networkidle' });
			await page.evaluate(() => Object.assign(window, { isOld: true }));
			// Typed at once, so that the words are there before the script fails
			await page.evaluate((word) => {
				const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true });
				document.body.dispatchEvent(event);
				(document.activeElement as HTMLInputElement).value = word;
			}, word);
			await expect(page, path).toHaveURL(`/plugins#search=${word}`);
			// Asking in the middle of the change to the new page fails, so ask again
			await expect.poll(() => page.evaluate(() => 'isOld' in window).catch(() => true), path).toBe(false);
			await expect(page.getByRole('main').getByRole('searchbox'), path).toHaveValue(word);
			await expect(page.getByRole('main').locator(`a[href="/plugins/${KNOWN.id}"]`).first(), path).toBeVisible();
		}
		expect(asked.length).toBeGreaterThan(20);
		expect(asked.filter((address) => address.includes(word) && !address.includes('/plugins#'))).toEqual([]);
		// Scripts still on their way when the test ends would fail it
		await page.unrouteAll({ behavior: 'ignoreErrors' });
	});

	test('The search box waits for the complete styles', async ({ page }) => {
		let release = () => {};
		const held = new Promise<void>((resolve) => (release = resolve));
		await page.route('**/_app/immutable/**/*.css', async (route) => {
			await held;
			await route.continue();
		});
		await page.goto('/privacy', { waitUntil: 'commit' });
		await expect(page.getByRole('banner')).toBeVisible();
		await expect(async () => {
			await page.keyboard.press('Control+k');
			await expect(page.locator('input[tabindex="-1"]')).toBeFocused({ timeout: 300 });
		}).toPass();
		await page.keyboard.type('dataview');
		await page.waitForTimeout(700);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		release();
		await expect(page.getByRole('dialog').getByRole('combobox')).toHaveValue('dataview');
	});

	test('Styles are left out only when a page has none of their classes', () => {
		const css =
			'a{color:red}.a,.b\\:c:hover{color:red}.d .e{color:red}.f:not(.g){color:red}.h:is(.dark *){color:red}' +
			'.w-1\\/2{width:50%}.x{content:"}.y{"}@media (min-width:1px){.sm\\:p{color:red}.z{color:red}}@media print{.z{color:red}}' +
			'@keyframes spin{to{rotate:1turn}}.dark{color:red}';
		const page = (classes: string) =>
			slimStyles(
				`<head><link href="/a.css" rel="stylesheet" disabled media="(max-width: 0)">\n<style>${css}</style></head><p class="${classes}">`
			).match(/<style>(.*)<\/style>/)![1];
		const always = 'a{color:red}@keyframes spin{to{rotate:1turn}}.dark{color:red}';
		expect(page('')).toBe(always);
		expect(page('b:c e')).toBe(always.replace('}@', '}.a,.b\\:c:hover{color:red}@'));
		expect(page('d e')).toContain('.d .e{');
		expect(page('f h')).toContain('.f:not(.g){color:red}.h:is(.dark *){color:red}');
		expect(page('w-1/2 x sm:p')).toContain(
			'.w-1\\/2{width:50%}.x{content:"}.y{"}@media (min-width:1px){.sm\\:p{color:red}}@keyframes'
		);
	});

	test('The plugins page opens the same with and without choices spelled out', async ({ request }) => {
		const rows = async (query: string) =>
			[...(await (await request.get(`/plugins${query}`)).text()).matchAll(/href="\/plugins\/([^"/]+)"/g)].map(
				([, id]) => id
			);
		const opening = await rows('');
		expect(opening.length).toBeGreaterThan(49);
		expect(await rows('?utm_source=test')).toEqual(opening);
		expect(await rows('?page=1&sort=week&direction=desc')).toEqual(opening);
		expect(await rows('?page=2')).not.toEqual(opening);
	});

	test('A click on a link is answered while the next page loads', async ({ page }) => {
		await page.goto('/');
		await page.waitForLoadState('networkidle');
		let release = () => {};
		const held = new Promise<void>((resolve) => (release = resolve));
		await page.route('**/__data.json*', async (route) => {
			await held;
			await route.continue();
		});
		await page.getByRole('banner').getByRole('link', { name: 'Categories' }).first().click();
		await expect(page.getByTestId('loading-bar')).toBeVisible();
		release();
		await expect(page).toHaveURL(/\/categories$/);
		await expect(page.getByTestId('loading-bar')).toHaveCount(0);
	});
});
