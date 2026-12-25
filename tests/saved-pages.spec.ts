import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type APIRequestContext } from '@playwright/test';

// Start the site with REQUESTS_DIR set to a folder, and set the same folder here
const folder = process.env.REQUESTS_DIR;
test.skip(!folder, 'REQUESTS_DIR is not set');

const html = '<title>Tea &amp; cake</title><h1>First</h1>';

async function save(request: APIRequestContext, data: object = { html }) {
	const response = await request.post('/api/pages', { data });
	expect(response.status()).toBe(201);
	return response.json();
}

const filed = (id: string) =>
	JSON.parse(fs.readFileSync(path.join(folder!, 'pages/saved', `${id}.json`), 'utf-8'));

test('an agent saves, changes and deletes a page, and the link stays the same', async ({ page, request }) => {
	const { id, key, link, privateLink } = await save(request);
	expect(privateLink).toBe(`${link}#key=${key}`);
	const headers = { authorization: `Bearer ${key}` };

	await page.goto(`/p/${id}`);
	await expect(page.getByTestId('custom-bar')).toContainText('Made by a visitor, not by us');
	await expect(page).toHaveTitle('Tea & cake | Observatory');
	await expect(page.frameLocator('iframe').locator('h1')).toHaveText('First');
	await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);

	const change = { html: '<title>New</title><h1>Second</h1>' };
	expect((await request.put(`/api/pages/${id}`, { data: change })).status()).toBe(404);
	const wrong = { authorization: 'Bearer aaaaaaaaaaaaaaaaaaaaaaaa' };
	expect((await request.put(`/api/pages/${id}`, { data: change, headers: wrong })).status()).toBe(404);
	expect((await request.put(`/api/pages/${id}`, { data: change, headers })).ok()).toBe(true);
	await page.reload();
	await expect(page.frameLocator('iframe').locator('h1')).toHaveText('Second');

	expect((await request.delete(`/api/pages/${id}`, { headers })).ok()).toBe(true);
	expect((await request.get(`/p/${id}`)).status()).toBe(404);
	expect((await request.get(`/api/pages/${id}`)).status()).toBe(404);
});

test('we keep the page and its days, and neither the key nor who sent it', async ({ request }) => {
	const { id, key } = await save(request);
	const kept = filed(id);
	expect(Object.keys(kept).sort()).toEqual(
		['changed', 'html', 'inGallery', 'keyHash', 'reported', 'saved', 'title'].sort()
	);
	expect(JSON.stringify(kept)).not.toContain(key);
	expect(kept.saved).toMatch(/^\d{4}-\d\d-\d\d$/);
	const seen = await (await request.get(`/api/pages/${id}`)).json();
	expect(Object.keys(seen).sort()).toEqual(['html', 'id', 'inGallery', 'isNew', 'reported', 'title']);
	const response = await request.get(`/p/${id}`);
	expect(await response.text()).not.toContain(kept.keyHash);
	expect(response.headers()['cache-control']).toContain('no-store');
});

test('a person saves a page, shows it in the gallery and deletes it', async ({ page, context }) => {
	const name = `Gallery ${Date.now()}`;
	await page.goto('/customize', { waitUntil: 'networkidle' });
	await page.getByLabel('The HTML of your page').fill(`<title>${name}</title><h1>${name}</h1>`);
	await page.getByRole('button', { name: 'Open my page' }).click();
	await page.getByRole('button', { name: 'Save it' }).click();
	await expect(page).toHaveURL(/\/p\/[a-z2-9]{8}$/);
	await expect(page.getByRole('heading', { name: 'Your page is live' })).toBeVisible();
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.getByRole('button', { name: 'Copy private link' }).click();
	const own = await page.evaluate(() => navigator.clipboard.readText());
	expect(own).toMatch(/\/p\/[a-z2-9]{8}#key=/);
	await page.getByRole('button', { name: 'Show in the gallery' }).click();
	await expect(page.getByRole('status')).toHaveText('It is in the gallery now');

	await page.goto('/customize');
	const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name }) });
	await card.scrollIntoViewIfNeeded();
	await expect(card.frameLocator('iframe').locator('h1')).toHaveText(name);
	await page.getByRole('link', { name }).click();
	await expect(page.getByTestId('custom-bar')).toContainText(name);
	await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText(name);
	await expect(page.getByRole('button', { name: 'Make one like it' })).toBeVisible();

	await page.goto(own);
	await page.getByRole('button', { name: 'Delete' }).click();
	await page.getByRole('button', { name: 'Really delete it?' }).click();
	await expect(page.getByText('Your page is deleted.')).toBeVisible();
	await expect(page.getByRole('link', { name })).toHaveCount(0);
});

test('a reported page leaves the gallery, and visitors are asked before it opens', async ({ page, request }) => {
	const title = `Reported ${Date.now()}`;
	const { id, key } = await save(request, { html: `<title>${title}</title><h1>Hello</h1>`, gallery: true });
	const shown = async () => (await (await request.get('/api/pages')).json()).pages.some((one: { id: string }) => one.id === id);
	expect(await shown()).toBe(true);
	await page.goto(`/p/${id}`);
	await page.getByRole('button', { name: 'Report' }).click();
	await page.getByRole('button', { name: 'Really report it?' }).click();
	await expect(page.getByRole('heading', { name: 'Someone reported this page' })).toBeVisible();
	await expect(page.locator('iframe')).toHaveCount(0);
	// Its maker can't undo that
	await request.put(`/api/pages/${id}`, { data: { gallery: true }, headers: { authorization: `Bearer ${key}` } });
	expect(await shown()).toBe(false);
	await page.getByRole('button', { name: 'Open it anyway' }).click();
	await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText('Hello');
});

test('a page cannot read its maker\'s key', async ({ page, request }) => {
	const { id, key } = await save(request, {
		html: `<p id="out"></p><script>setInterval(() => { document.querySelector('base')?.remove(); out.textContent += document.baseURI + document.URL + document.referrer; }, 50)</script>`
	});
	await page.goto(`/p/${id}#key=${key}`);
	await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();
	await expect(page.frameLocator('iframe').locator('#out')).toContainText(`/p/${id}`);
	await page.waitForTimeout(300);
	await expect(page.frameLocator('iframe').locator('#out')).not.toContainText(key);
	expect(page.url()).not.toContain(key);
});

test('the maker keeps the key after "Skip to content", and when we cannot check it', async ({ page, request }) => {
	const { id, key } = await save(request);
	await page.goto(`/p/${id}#key=${key}`);
	const remove = page.getByRole('button', { name: 'Delete' });
	await expect(remove).toBeVisible();
	await page.evaluate(() => (location.hash = '#main'));
	await page.waitForTimeout(300);
	await expect(remove).toBeVisible();
	await page.reload();
	await expect(remove).toBeVisible();

	await page.route(`**/api/pages/${id}`, (route) => route.fulfill({ status: 503, body: '{}' }));
	await page.goto('/data');
	await page.goto(`/p/${id}#key=${key}`);
	await expect(remove).toBeVisible();
});

test('the maker keeps the key after a reload and "Back"', async ({ page, request }) => {
	const { id, key } = await save(request);
	await page.goto(`/p/${id}#key=${key}`);
	const remove = page.getByRole('button', { name: 'Delete' });
	await expect(remove).toBeVisible();
	await page.reload();
	await expect(remove).toBeVisible();
	await page.getByTestId('custom-bar').getByRole('link', { name: 'Observatory' }).click();
	await expect(page).toHaveURL('/');
	await page.goBack();
	await expect(remove).toBeVisible();
	expect(page.url()).not.toContain('key');
});

test('a page in the gallery, or a click beside a page, opens nothing', async ({ page, request }) => {
	const title = `Pushy ${Date.now()}`;
	const { id } = await save(request, {
		html: `<title>${title}</title><h1>Up</h1><script>setInterval(() => parent.postMessage({ open: '/plugins/dataview' }, '*'), 1000)</script>`,
		gallery: true
	});
	await page.goto('/customize');
	const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: title }) });
	await card.scrollIntoViewIfNeeded();
	await expect(card.frameLocator('iframe').locator('h1')).toHaveText('Up');
	await page.getByRole('heading', { name: 'Pages people made' }).click();
	await page.waitForTimeout(2000);
	await expect(page).toHaveURL('/customize');

	await page.goto(`/p/${id}`);
	await expect(page.frameLocator('iframe').locator('h1')).toHaveText('Up');
	await page.getByText('Made by a visitor, not by us').click();
	await page.waitForTimeout(2000);
	await expect(page).toHaveURL(`/p/${id}`);
	// A click in the page itself counts
	await page.frameLocator('iframe').locator('h1').click();
	await expect(page).toHaveURL('/plugins/dataview');
});

test('a made-up key opens nothing', async ({ page, request }) => {
	const { id } = await save(request);
	await request.post(`/api/pages/${id}/report`, { data: {} });
	await page.goto(`/p/${id}#key=aaaaaaaaaaaaaaaaaaaaaaaa`);
	await expect(page.getByRole('heading', { name: 'Someone reported this page' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
});

test('a deleted page stays deleted when it is changed at the same moment', async ({ request }) => {
	const { id, key } = await save(request, { html, gallery: true });
	const headers = { authorization: `Bearer ${key}` };
	const change = (n: number) => request.put(`/api/pages/${id}`, { data: { html: `<h1>${n}</h1>` }, headers });
	const [, , , deleted] = await Promise.all([change(1), change(2), change(3), request.delete(`/api/pages/${id}`, { headers }), change(4), change(5)]);
	expect(deleted.ok()).toBe(true);
	expect((await request.get(`/api/pages/${id}`)).status()).toBe(404);
	const { pages } = await (await request.get('/api/pages')).json();
	expect(pages.some((one: { id: string }) => one.id === id)).toBe(false);
});

test('a title or page cannot break out of our own page', async ({ page, request }) => {
	const { id } = await save(request, {
		html: `<title>&lt;/script&gt;&lt;img src=x onerror=parent.hacked=1&gt;</title></script><script>try { parent.hacked = 1 } catch {}</script><!--<script>`,
		gallery: true
	});
	await page.goto(`/p/${id}`);
	await expect(page.locator('iframe')).toBeVisible();
	await page.goto('/customize');
	await expect(page.locator(`a[href="/p/${id}"]`)).toBeVisible();
	expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test('refuses what is not a page, is too long, or comes from a form on another site', async ({ request }) => {
	expect((await request.post('/api/pages', { data: { html: 'words' } })).status()).toBe(400);
	expect((await request.post('/api/pages', { data: { html: '<' + 'a'.repeat(300_000) } })).status()).toBe(400);
	expect((await request.post('/api/pages', { form: { html } })).status()).toBeGreaterThanOrEqual(400);
	expect((await request.get('/api/pages/..%2Fgallery')).status()).toBe(404);
});
