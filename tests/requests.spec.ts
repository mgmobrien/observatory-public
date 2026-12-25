import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// Start the site with REQUESTS_DIR set to a folder, and set the same folder here
const folder = process.env.REQUESTS_DIR;

function savedMessages() {
	const root = join(folder!, 'requests');
	if (!existsSync(root)) return [];
	return readdirSync(root).flatMap((day) =>
		readdirSync(join(root, day)).map((file) =>
			JSON.parse(readFileSync(join(root, day, file), 'utf-8'))
		)
	);
}

test.describe('Requests', () => {
	test('refuses messages it cannot use', async ({ request }) => {
		const send = (data: unknown) => request.post('/api/requests', { data });
		expect((await send({ message: ' ', from: 'person' })).status()).toBe(400);
		expect((await send({ message: 'x'.repeat(501), from: 'person' })).status()).toBe(400);
		expect((await send({ message: 'hello' })).status()).toBe(400);
		const plain = await request.post('/api/requests', {
			headers: { 'Content-Type': 'text/plain' },
			data: '{"message":"hello","from":"person"}'
		});
		// SvelteKit itself may refuse this first, with a 403
		expect([403, 415]).toContain(plain.status());
	});

	test('a filled-in link sends nothing until the person does', async ({ page }) => {
		test.skip(!folder, 'REQUESTS_DIR is not set');
		const addresses: string[] = [];
		page.on('request', (r) => addresses.push(r.url()));
		const message = `xqzzv form ${Date.now()}`;
		await page.goto(`/requests#want=${encodeURIComponent(message)}`, { waitUntil: 'networkidle' });
		await expect(page.getByLabel('Your message')).toHaveValue(message);
		expect(addresses.filter((url) => url.includes('/api/requests'))).toEqual([]);

		await page.getByRole('button', { name: 'Send', exact: true }).click();
		await expect(page.getByText('Thank you, we got your message')).toBeVisible();
		expect(savedMessages().filter((saved) => saved.message === message)).toEqual([
			{ message, from: 'person', date: new Date().toISOString().slice(0, 10) }
		]);
		// Playwright reports the whole address, but a browser never sends the part after the #
		expect(addresses.filter((url) => url.split('#')[0].includes('xqzzv'))).toEqual([]);
		await page.getByRole('button', { name: 'Write another' }).click();
		await expect(page.getByLabel('Your message')).toHaveValue('');
	});

	test('keeps the message when sending fails', async ({ page }) => {
		await page.route('**/api/requests', (route) => route.fulfill({ status: 503, body: '{}' }));
		await page.goto('/requests', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: 'Send', exact: true }).click();
		await expect(page.getByText('Write something first.')).toBeVisible();
		await page.getByRole('button', { name: "I couldn't find…" }).click();
		await page.getByLabel('Your message').pressSequentially('a map');
		await page.getByRole('button', { name: 'Send', exact: true }).click();
		await expect(page.getByText("didn't get through")).toBeVisible();
		await expect(page.getByLabel('Your message')).toHaveValue("I couldn't find a map");
	});

	test('an answer that did not help leads to the form', async ({ page }) => {
		await page.route('**/api/answers', (route) => route.fulfill({ status: 503, body: '{}' }));
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.locator('#home-search').fill('how do I xqzzv');
		await expect(page.getByText('Enter to ask')).toBeVisible();
		await page.locator('#home-search').press('Enter');
		const asks = page.waitForRequest('**/api/answers');
		await expect(page.getByText("I can't answer right now")).toBeVisible();
		await page.getByRole('button', { name: 'Try again' }).click();
		await asks;
		await expect(page.getByText("I can't answer right now")).toBeVisible();
		const again = page.waitForRequest('**/api/answers');
		await page.locator('#home-search').press('Enter');
		await again;
		await page.getByRole('link', { name: 'tell us what is missing' }).click();
		await expect(page.getByLabel('Your message')).toHaveValue(
			"I couldn't find this: how do I xqzzv"
		);
	});

	test('saves a message with only its words and the date', async ({ request }) => {
		test.skip(!folder, 'REQUESTS_DIR is not set');
		const message = `xqzzv ${Date.now()}`;
		await request.post('/api/requests', { data: { message, from: 'agent' } });
		expect(savedMessages().filter((saved) => saved.message === message)).toEqual([
			{ message, from: 'agent', date: new Date().toISOString().slice(0, 10) }
		]);
	});

	// Last, because it uses up the limit for this address
	test('limits how many messages one address can send', async ({ request }) => {
		test.skip(!folder, 'REQUESTS_DIR is not set');
		const statuses: number[] = [];
		for (let i = 0; i < 12; i++) {
			const response = await request.post('/api/requests', {
				data: { message: `flood ${i}`, from: 'agent' }
			});
			statuses.push(response.status());
		}
		expect(statuses[0]).toBe(201);
		expect(statuses.at(-1)).toBe(429);
	});
});
