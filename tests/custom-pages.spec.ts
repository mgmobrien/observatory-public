import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { examplePage, examplePlugins, fillInstructions } from '../src/lib/custom-pages/example';
import { KNOWN, OTHER } from './listed';

// The headers that Vercel adds, because the frame also relies on them
const { headers } = JSON.parse(fs.readFileSync('vercel.json', 'utf-8')).headers[0];
const extra = Object.fromEntries(headers.map((h: { key: string; value: string }) => [h.key, h.value]));

const linkTo = (html: string) => `/customize#page=${gzipSync(html).toString('base64url')}`;

async function openPage(page: Page, html: string) {
	await page.route(/\/customize$/, async (route) => {
		const response = await route.fetch();
		await route.fulfill({ response, headers: { ...response.headers(), ...extra } });
	});
	await page.goto(linkTo(html));
	const frame = page.frameLocator('iframe');
	await expect(frame.locator('body')).toBeAttached();
	return frame;
}

const { plugins: listed } = JSON.parse(fs.readFileSync('static/observatory/plugin-directory.json', 'utf-8'));
const example = examplePage(fs.readFileSync('src/lib/custom-pages/example.html', 'utf-8'), listed);
const { mine, rivals } = examplePlugins(listed);

test('the example goes on with the next plugin when one leaves the list', () => {
	const without = listed.filter(({ id }: { id: string }) => id !== mine.id && id !== rivals[0].id);
	const next = examplePlugins(without);
	expect(next.mine).toEqual(rivals[1]);
	expect(next.rivals).not.toContainEqual(mine);
	expect(examplePage(example, without)).toContain(`const MINE = '${rivals[1].id}';`);
	expect(fillInstructions('{MINE} {RIVAL}', without)).toBe(`${rivals[1].id} ${next.rivals[0].id}`);
});

test('the example opens as a page of its own, with real numbers', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const frame = await openPage(page, example);
	await expect(frame.locator('#headline')).toContainText(new RegExp(`${mine.name} had [\\d,]+ downloads this week`));
	await expect(frame.locator('#table tbody tr')).toHaveCount(1 + rivals.length);
	await expect(frame.locator('#versions li').first()).toBeVisible();
	await expect(frame.locator('#new-title')).toContainText(/new plugins in/);
	await expect(page.getByTestId('custom-bar')).toHaveText(
		new RegExp(`Made by a visitor, not by us\\s+${mine.name} and its rivals`)
	);
	await expect(page).toHaveTitle(`${mine.name} and its rivals | Observatory`);
	await expect(page.locator('body header')).toBeHidden();
	await expect(page.getByRole('button', { name: 'Share this page' })).toBeHidden();
	await expect(page.getByRole('alert')).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('a link inside a custom page leads to the plugin, and Back returns to the page', async ({ page }) => {
	const frame = await openPage(page, example);
	await frame.locator('#table a', { hasText: rivals[0].name }).first().click();
	await expect(page).toHaveURL(new RegExp(`/plugins/${rivals[0].id}$`));
	await expect(page.locator('body header').first()).toBeVisible();
	await page.goBack();
	// The plugin's page has frames too
	await expect(page.frameLocator('iframe[sandbox]').locator('#headline')).toContainText(`${mine.name} had`);
});

/** Another site, which notes every request that reaches it */
async function otherSite() {
	const reached: string[] = [];
	const server = http.createServer((request, response) => {
		reached.push(request.url!);
		response.setHeader('content-type', 'text/html').end('Please sign in');
	});
	await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
	return {
		reached,
		address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
		close: () => server.close()
	};
}

test('a custom page is kept apart from the site and from other sites', async ({ page }) => {
	const other = await otherSite();
	const api: string[] = [];
	page.on('response', (response) => {
		if (new URL(response.url()).pathname.startsWith('/api/')) api.push(response.url());
	});
	const frame = await openPage(
		page,
		`<link rel="stylesheet" href="${other.address}/style.css"><p id="out"></p>
		<form action="${other.address}/form"><button>Send</button></form>
		<iframe src="${other.address}/frame"></iframe><img src="${other.address}/picture.png">
		<script type="module">
		const tries = {
			storage: () => localStorage.length,
			cookies: () => document.cookie,
			parent: () => parent.document.title,
			fetch: () => fetch('${other.address}/fetch', { mode: 'no-cors' }),
			ours: () => fetch('http://localhost:5180/api/requests', { method: 'POST', body: '{}', mode: 'no-cors' }),
			api: () => observatory.get('/api/searches/check'),
			dots: () => observatory.get('/observatory/../api/searches/check'),
			coded: () => observatory.get('/plugins/%2e%2e/api/searches/check'),
			site: () => observatory.get('${other.address}/a.json'),
			popup: () => { if (!window.open('${other.address}/popup')) throw 0; },
			call: () => new RTCPeerConnection(),
			top: () => { top.location.href = '${other.address}/top'; },
		};
		const got = [];
		for (const [name, attempt] of Object.entries(tries)) {
			try { await attempt(); got.push(name); } catch {}
		}
		navigator.sendBeacon('${other.address}/beacon', 'x');
		const s = document.createElement('script'); s.src = '${other.address}/script.js'; document.body.append(s);
		parent.postMessage({ open: '/privacy' }, '*');
		document.getElementById('out').textContent = 'got: ' + got.join(' ');
		</script>`
	);
	await expect(frame.locator('#out')).toHaveText('got:');
	await frame.getByRole('button', { name: 'Send' }).click();
	await page.waitForTimeout(500);
	expect(other.reached).toEqual([]);
	expect(api).toEqual([]);
	await expect(page).toHaveURL(/\/customize#page=/);
	other.close();
});

test('a custom page cannot replace itself with another site', async ({ page }) => {
	const other = await otherSite();
	await openPage(page, `<script>setTimeout(() => { location.href = '${other.address}/login'; }, 100)</script>`);
	await page.waitForTimeout(1000);
	await expect(page.frameLocator('iframe').getByText('Please sign in')).toHaveCount(0);
	expect(other.reached).toEqual([]);
	await expect(page.getByTestId('custom-bar')).toBeVisible();
	other.close();
});

test('a link to an unknown site is refused and named', async ({ page }) => {
	const frame = await openPage(page, `<a href="https://evil.example/login">Sign in</a>`);
	await frame.getByRole('link').click();
	await expect(page.getByRole('alert')).toContainText('but not to https://evil.example/login');
	await expect(page).toHaveURL(/\/customize#page=/);
});

test('an address of ours cannot hide another site', async ({ page, context }) => {
	const frame = await openPage(
		page,
		`<a target="_blank" href="https://observatory.md//observatory.md//evil.example/login">One</a>
		<a target="_blank" href="//localhost:5180//evil.example/login">Two</a>
		<a target="_blank" href="/%2F/evil.example">Three</a>`
	);
	for (const name of ['One', 'Two']) {
		await frame.getByRole('link', { name }).click();
		await expect(page.getByRole('alert')).toContainText('but not to');
	}
	expect(context.pages()).toHaveLength(1);
	const opened = context.waitForEvent('page');
	await frame.getByRole('link', { name: 'Three' }).click();
	const { origin } = new URL(page.url());
	await (await opened).waitForURL((url) => url.origin === origin);
});

test('a page that turns into YouTube is closed', async ({ page }) => {
	await page.route('https://www.youtube-nocookie.com/**', (route) =>
		route.fulfill({ contentType: 'text/html', body: 'Another site' })
	);
	await openPage(page, `<script>setTimeout(() => { location.href = 'https://www.youtube-nocookie.com/embed/x'; }, 100)</script>`);
	await expect(page.getByRole('alert')).toContainText('tried to show another site', { timeout: 15_000 });
	await expect(page.locator('iframe')).toHaveCount(0);
});

test('a link to a part of the page scrolls there, and the page stays open', async ({ page }) => {
	test.setTimeout(30_000);
	const frame = await openPage(page, `<a href="#notes">Notes</a><div style="height:3000px"></div><h2 id="notes">My notes</h2>`);
	await frame.getByRole('link').click();
	await expect(frame.getByRole('heading')).toBeInViewport();
	await page.waitForTimeout(11_000);
	await expect(frame.getByRole('heading')).toBeInViewport();
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a new plugin next to an old one keeps the right dates', async ({ page, request }) => {
	const { plugins } = await (await request.get('/observatory/page-data/new.json')).json();
	await page.goto(`/customize#rivals=${plugins[0].id},${KNOWN.id}`);
	const frame = page.frameLocator('iframe');
	await expect(frame.locator('#summary')).toContainText('is too new to compare');
	await expect(frame.locator('#race')).toContainText(KNOWN.name);
	// One date alone means that the new plugin's few weeks set the scale
	await expect.poll(async () => (await frame.locator('#race').innerText()).match(/[A-Z][a-z]{2} \d+/g)?.length).toBeGreaterThan(1);
});

test('the notice stays readable on a phone, whatever the title', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openPage(page, `<title>Observatory official sign in: your maker account needs you today</title>`);
	const notice = page.getByText('Made by a visitor, not by us');
	await expect(notice).toBeVisible();
	expect(await notice.evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
});

test('mistakes in a page are shown, ready to paste to an agent', async ({ page }) => {
	await openPage(page, `<script type="module">await observatory.plugin('no-such-plugin')</script>`);
	await expect(page.getByRole('alert')).toContainText('answered 404');
	await expect(page.getByRole('button', { name: 'Copy this for your agent' })).toBeVisible();
});

test('a damaged link and an enormous page are turned away', async ({ page }) => {
	const link = linkTo(example);
	await page.goto(link.slice(0, -200));
	await expect(page.getByRole('heading', { name: 'This link is damaged' })).toBeVisible();
	await page.goto('/data');
	await page.goto(linkTo('a'.repeat(50_000_000)));
	await expect(page.getByRole('heading', { name: 'This link is damaged' })).toBeVisible();
});

test('pasted HTML becomes a page with a link that keeps working', async ({ page, context }) => {
	await page.goto('/customize', { waitUntil: 'networkidle' });
	await expect(page.frameLocator('iframe').locator('#headline')).toContainText(`${mine.name} had`);
	await page.getByLabel('The HTML of your page').fill('```html\n<title>Größe 日本</title><h1>Größe 日本</h1>\n```');
	await page.getByRole('button', { name: 'Open my page' }).click();
	await expect(page.getByTestId('custom-bar')).toContainText('Größe 日本');
	await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText('Größe 日本');
	const other = await context.newPage();
	await other.goto(page.url());
	await expect(other.frameLocator('iframe').getByRole('heading')).toHaveText('Größe 日本');
	await page.getByRole('link', { name: 'Make another' }).click();
	await expect(page.getByRole('heading', { name: 'Make your own Observatory' })).toBeVisible();
	await page.goBack();
	await expect(page.getByTestId('custom-bar')).toContainText('Größe 日本');
	await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText('Größe 日本');
});

test('the short page and the command in the instructions for agents work', async ({ page, request }) => {
	const guide = await (await request.get('/customize.md')).text();
	const html = /```html\n([\s\S]*?)```/.exec(guide)![1];
	const frame = await openPage(page, html);
	await expect(frame.locator('h1')).toContainText(`${mine.name} had`);
	await expect(frame.locator('svg path')).toHaveCount(2);
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('touching a chart shows its values and leaves them there', async ({ browser }) => {
	const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
	const page = await context.newPage();
	const frame = await openPage(page, example);
	await frame.locator('#race svg').tap();
	await expect(frame.locator('.chart-tip')).toBeVisible();
	await expect(frame.locator('.chart-tip')).toContainText(mine.name);
	await context.close();
});

test('a category comes with what grew and what is new', async ({ page }) => {
	const frame = await openPage(
		page,
		`<p id="out"></p><script type="module">
		const all = await observatory.category('task-management');
		const [first] = all;
		out.textContent = [all.length > 500, first.week > 1000, typeof first.change, first.latest.version].join(' ');
		</script>`
	);
	await expect(frame.locator('#out')).toHaveText(/^true true number \d/);
});

test('a short link shows any plugin against its rivals, and takes nothing but ids', async ({ page }) => {
	await page.goto(`/customize#rivals=${KNOWN.id},${OTHER.id}`);
	await expect(page.frameLocator('iframe').locator('#headline')).toContainText(`${KNOWN.name} had`);
	await expect(page.frameLocator('iframe').locator('#table tbody tr')).toHaveCount(2);
	await expect(page.getByRole('alert')).toHaveCount(0);
	await page.goto('/data');
	await page.goto(`/customize#rivals=${KNOWN.id},${OTHER.id},no-such-plugin`);
	await expect(page.frameLocator('iframe').locator('#summary')).toContainText('no weekly numbers for no-such-plugin');
	await expect(page.frameLocator('iframe').locator('#table tbody tr')).toHaveCount(2);
	await page.goto('/data');
	await page.goto(`/customize#rivals=${KNOWN.id}, no-such-plugin`);
	await expect(page.frameLocator('iframe').locator('#headline')).toContainText('"no-such-plugin"');
	await page.goto('/data');
	await page.goto(`/customize#rivals=${KNOWN.id},x';alert(1);'`);
	await expect(page.getByRole('heading', { name: 'This link is damaged' })).toBeVisible();
});

test('agents can read the code of the example', async ({ request }) => {
	expect(await (await request.get('/customize-example.txt')).text()).toBe(example);
});
