import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { KNOWN } from './listed';
import { expect, test } from '@playwright/test';
import { LOOK_CHOICES as LOOKS } from '../src/lib/embed/looks';
import { DEFAULTS, changeCode, embedPath, pictureCode, readCode, readOptions, websiteCode } from '../src/lib/embed/options';
import { chartsOn } from '../src/lib/share';

const local = (address: string) => address.replace('https://observatory.md', '');
const PAGES = [
	'/',
	'/this-week',
	'/leaders',
	'/plugins',
	'/categories',
	'/makers',
	'/unlisted',
	'/themes',
	'/new',
	'/updates',
	'/departed',
	'/boom',
	'/guides/falling-downloads',
	'/plugins/dataview',
	'/makers/zsviczian',
	'/categories/ai-assistance',
	'/categories/ai-assistance/ai-chat'
];
const CHARTS = PAGES.flatMap((page) => chartsOn(page).map((chart) => ({ page, chart })));

test('The menu offers every look that can be drawn', () => {
	// Read as text, because the drawings can only be loaded by the build
	const all = /LOOKS: Look\[\] = \[(.*)\]/.exec(readFileSync('src/lib/cards/looks/index.ts', 'utf8'))![1].split(', ');
	expect(all).toHaveLength(LOOKS.length);
	for (const { id, name, about } of LOOKS) {
		const file = readFileSync(`src/lib/cards/looks/${id}.ts`, 'utf8');
		expect(file).toContain(`id: '${id}'`);
		expect(file).toContain(`name: '${name}'`);
		expect(file).toContain(`about: '${about}'`);
	}
});

// Addresses in code that people have pasted can't be changed by us, so these must stay as they are
test('An address of an embedded chart keeps its meaning', () => {
	const params = new URLSearchParams(
		'look=focus&theme=dark&shape=tall&colors=ff5500,2266cc,oops&highlight=dataview,Smart%20Connections&title=off&background=fff8e7&on=2026-12-23'
	);
	const options = readOptions(params);
	expect(options).toEqual({
		look: 'focus',
		theme: 'dark',
		shape: 'tall',
		colors: ['ff5500', '2266cc'],
		highlight: ['dataview', 'Smart Connections'],
		title: false,
		background: 'fff8e7',
		on: '2026-12-23'
	});
	expect(readOptions(new URLSearchParams('look=<b>&theme=x&shape=9&background=url(x)&on=today'))).toEqual(DEFAULTS);
	expect(embedPath('/plugins/dataview', 'compare', { view: 'rank' }, options)).toBe(
		'/embed/plugins/dataview/chart/compare?view=rank&look=focus&theme=dark&shape=tall&colors=ff5500,2266cc&highlight=dataview,Smart%20Connections&title=off&background=fff8e7&on=2026-12-23'
	);
	expect(embedPath('/', 'explorer', {}, DEFAULTS, '.png')).toBe('/embed/chart/explorer.png?look=site');
});

test('The code carries a visible link, and can be read back and changed', () => {
	const chart = { page: '/plugins/dataview', chart: 'compare', choice: { view: 'rank' }, options: { ...DEFAULTS } };
	const code = websiteCode({ ...chart, title: 'A "quoted" <title>' });
	expect(code).toContain('<p>Chart by <a href="https://observatory.md/plugins/dataview">Observatory</a></p>');
	expect(code).toContain('title="A &quot;quoted&quot; &lt;title&gt;"');
	expect(readCode(code)).toEqual(chart);
	for (const both of [true, false])
		expect(readCode(pictureCode({ ...chart, title: 'x' }, both))?.chart).toBe('compare');
	expect(readCode('<p>nothing</p>')).toBeNull();

	const mine = code.replace('border-radius:12px', 'border:2px solid red').replace('Chart by', 'Thanks to');
	const changed = changeCode(mine, { ...chart, options: { ...DEFAULTS, look: 'focus', shape: 'square' } });
	expect(changed).toContain('look=focus&amp;shape=square"');
	expect(changed).toContain('aspect-ratio:1;border:0;border:2px solid red');
	expect(changed).toContain('Thanks to');
});

test('Other sites may show the charts, and only the charts', () => {
	const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
		headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
	};
	const sent = (path: string) =>
		headers
			.filter(({ source }) => new RegExp(`^${source}$`).test(path))
			.flatMap((rule) => rule.headers.map(({ key, value }) => `${key}: ${value}`.toLowerCase()))
			.join('\n');
	expect(sent('/plugins/dataview')).toContain('x-frame-options');
	for (const path of ['/embed/chart/explorer', '/embed/plugins/dataview/chart/compare']) {
		expect(sent(path)).not.toContain('x-frame-options');
		expect(sent(path)).not.toContain('frame-ancestors');
		expect(sent(path)).toContain('nosniff');
	}
});

test.describe('Every chart can be embedded', () => {
	CHARTS.forEach(({ page, chart }, i) => {
		// Each chart in one look, in turn, so that every look meets many kinds of charts
		const look = LOOKS[i % LOOKS.length].id;
		test(`${page} ${chart} as ${look}`, async ({ request }) => {
			const path = embedPath(page, chart, {}, { ...DEFAULTS, look });
			const response = await request.get(path);
			expect(response.status()).toBe(200);
			const html = await response.text();
			expect(html).toContain('Observatory');
			expect(html).toMatch(/hrough [A-Z][a-z]+ \d+, \d{4}/);
			expect(html).not.toMatch(/NaN|undefined|Infinity/);
			expect(html).toContain('ref=embed');
			const policy = response.headers()['content-security-policy'];
			expect(policy).toContain("default-src 'none'");
			expect(policy).not.toContain('frame-ancestors');
			const picture = await request.get(embedPath(page, chart, {}, { ...DEFAULTS, look }, '.png'));
			expect(picture.headers()['content-type']).toBe('image/png');
			expect((await picture.body()).length).toBeGreaterThan(30_000);
		});
	});
});

test('An embedded chart stores nothing, asks no other host, and answers to a pointer', async ({ page, context, baseURL }) => {
	const asked = new Set<string>();
	const problems: string[] = [];
	page.on('request', (request) => asked.add(new URL(request.url()).host));
	page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
	page.on('pageerror', (error) => problems.push(error.message));
	// On another site's page. A real one, because browsers keep made-up sites away from this machine.
	const elsewhere = createServer((_, response) =>
		response.setHeader('content-type', 'text/html').end(
			`<link rel="icon" href="data:,"><iframe src="${baseURL}${embedPath('/plugins/dataview', 'downloads', {}, { ...DEFAULTS, look: 'focus' })}" style="width:700px;height:438px;border:0"></iframe>`
		)
	);
	await new Promise<void>((ready) => elsewhere.listen(0, '127.0.0.1', ready));
	const host = `127.0.0.1:${(elsewhere.address() as AddressInfo).port}`;
	await page.goto(`http://${host}/`);
	const frame = page.frameLocator('iframe');
	await expect(frame.locator('.layout:visible')).toHaveCount(1);
	await page.mouse.move(380, 300);
	await expect(frame.locator('#tip')).toBeVisible();
	await expect(frame.locator('#tip')).toContainText(/\d/);
	expect([...asked].sort()).toEqual([new URL(baseURL!).host, host].sort());
	expect(await context.cookies()).toEqual([]);
	expect(problems).toEqual([]);
	elsewhere.close();
});

test('A chart fits a narrow column without scrolling', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 360 });
	for (const { id } of LOOKS) {
		await page.goto(embedPath('/categories/ai-assistance/ai-chat', 'bands', {}, { ...DEFAULTS, look: id }));
		await expect(page.locator('.layout:visible')).toHaveCount(1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(320);
	}
});

test('What was never drawn or kept says so in the frame', async ({ request }) => {
	for (const path of ['/embed/plugins/dataview/chart/nonsense', '/embed/plugins/no-such-plugin/chart/downloads', '/embed/chart/explorer?on=2020-01-01', '/embed/chart/explorer?on=2999-01-01']) {
		const response = await request.get(path);
		expect([404, 503], path).toContain(response.status());
		expect(await response.text()).toContain('See it on Observatory');
	}
});

test('People set up a chart, freeze it and change the code', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/categories/ai-assistance/ai-chat');
	const share = page.locator('[data-share="bands"]');
	await expect(async () => {
		await share.getByRole('button', { name: 'Share or embed this chart' }).click();
		await expect(share.getByRole('button', { name: 'Embed on your site or in your notes' })).toBeVisible({ timeout: 1000 });
	}).toPass();
	await share.getByRole('button', { name: 'Embed on your site or in your notes' }).click();
	const dialog = page.getByRole('dialog', { name: 'Embed this chart' });
	const code = dialog.getByLabel('Code to paste');
	const preview = dialog.getByTitle('Preview of the chart');
	const copy = dialog.getByRole('button', { name: 'Copy the code' });
	await expect(copy).toBeEnabled();
	await dialog.getByRole('button', { name: 'One color', exact: true }).click();
	await dialog.locator('li button[aria-pressed]').first().click();
	await expect(preview).toHaveAttribute('src', /look=focus&highlight=[^&]+$/);
	const highlighted = (await preview.getAttribute('src'))!.split('&').at(-1)!;
	await expect(copy).toBeEnabled();
	await copy.click();
	const pasted = await page.evaluate(() => navigator.clipboard.readText());
	expect(pasted).toBe(await code.inputValue());
	// The same chart as in the preview
	expect((await page.request.get(local(/src="([^"]+)"/.exec(pasted)![1].replace(/&amp;/g, '&')))).status()).toBe(200);

	await code.fill((await code.inputValue()).replace('look=focus', 'look=site').replace('width:100%', 'width:80%'));
	await expect.poll(async () => (await preview.getAttribute('src'))!.endsWith(`look=site&${highlighted}`)).toBe(true);
	await expect(dialog.getByRole('button', { name: 'Like our site' })).toHaveAttribute('aria-pressed', 'true');
	// The next choice keeps what they wrote themselves
	await dialog.getByRole('button', { name: 'Square' }).click();
	await expect(code).toHaveValue(/shape=square[^]*width:80%/);
	await code.fill('hello');
	await expect(dialog.getByRole('alert')).toContainText('no address of a chart');
	await expect(copy).toBeDisabled();
	await dialog.getByRole('button', { name: 'README' }).click();
	await expect(code).toHaveValue(/<picture>/);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});

test('A name that is not in the chart is reported', async ({ request }) => {
	const html = await (await request.get(`/embed/plugins/${KNOWN.id}/chart/compare?highlight=${encodeURIComponent(KNOWN.name)},nonsense`)).text();
	expect(html).toContain('"missing":["nonsense"]');
});

test('A frozen chart keeps its day', async ({ page, request }) => {
	test.skip(!process.env.REQUESTS_DIR, 'It needs the keeper: see keeper/README.md');
	const live = await (await request.get('/embed/leaders/chart/replay')).text();
	const { date } = JSON.parse(/id="about">(.*?)<\/script>/.exec(live)![1]) as { date: string };
	const frozen = await request.get(`/embed/leaders/chart/replay?on=${date}`);
	expect(frozen.status()).toBe(200);
	expect(await frozen.text()).toContain('As it was on');
	await page.goto(`/embed/leaders/chart/replay?on=${date}&look=focus`);
	await expect(page.locator('.layout:visible')).toContainText(/On [A-Z]|As it was on/);
});

test('Every chart can be frozen today', async ({ request }) => {
	test.skip(!process.env.REQUESTS_DIR, 'It needs the keeper: see keeper/README.md');
	const { end } = await (await request.get('/observatory/this-week.json')).json();
	for (const { page, chart } of CHARTS) {
		const path = embedPath(page, chart, {}, { ...DEFAULTS, on: end });
		expect((await request.get(path)).status(), path).toBe(200);
	}
});

test('Only our own data files of the current day are kept', async ({ request }) => {
	test.skip(!process.env.REQUESTS_DIR, 'It needs the keeper: see keeper/README.md');
	const keeper = `${process.env.KEEPER_URL || 'http://localhost:5181'}/api/frozen`;
	const file = '/observatory/page-data/home.json';
	const { end } = await (await request.get('/observatory/this-week.json')).json();
	const ask = async (day: string, path: string) => (await request.get(keeper, { params: { day, path } })).status();
	for (const day of ['', 'today', '2026-12-2', '../2026-12-24', `${end}/..`]) expect(await ask(day, file), day).toBe(400);
	for (const path of [
		'',
		'/',
		'/llms.txt',
		'/api/pages.json',
		'//example.com/observatory/a.json',
		'https://example.com/observatory/a.json',
		'/observatory/../secret.json',
		'/observatory/..%2f..%2fsecret.json',
		'/observatory//a.json',
		'/observatory/a.json?b=.json',
		'/observatory/a.json#.json',
		'/observatory/a\\b.json'
	])
		expect(await ask(end, path), path).toBe(400);
	expect(await ask(end, '/observatory/top-plugins.json'), 'too large').toBe(400);
	expect(await ask(end, '/observatory/page-data/no-such-file.json')).toBe(404);
	expect(await ask('2020-01-01', file)).toBe(409);
	expect(await ask('2999-01-01', file)).toBe(409);
	expect(await ask(end, file)).toBe(200);
});

// Start the keeper with REQUESTS_DIR set to a folder, and set the same folder here
test('The numbers of a frozen day and those of today never stand in for each other', async ({ request }) => {
	const folder = process.env.REQUESTS_DIR;
	test.skip(!folder, 'REQUESTS_DIR is not set');
	const data = '/observatory/page-data/makers.json';
	const makers = await (await request.get(data)).json();
	const old = join(folder!, 'frozen-charts/2026-12-20', data);
	mkdirSync(dirname(old), { recursive: true });
	makers.makers = makers.makers.filter(({ place }: { place: number | null }) => place).slice(0, 7);
	writeFileSync(old, JSON.stringify(makers));
	const chart = async (on = '') => (await request.get(`/embed/makers/chart/map${on}`)).text();
	for (let i = 0; i < 2; i++) {
		expect(await chart('?on=2026-12-20')).toContain('out of 7 with several plugins');
		expect(await chart()).not.toContain('out of 7 with several plugins');
		expect(await (await request.get('/makers')).text()).not.toMatch(/\b7 makers\b/);
	}
});
