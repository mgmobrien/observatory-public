import { test, expect } from '@playwright/test';
import { createHash } from 'crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { maySetUp } from '../keeper/lib/inbox';

// Start the site with the same settings as in .github/actions/built-site/action.yml
const folder = process.env.REQUESTS_DIR;

// Long ago, so that no other test touches them
const SEARCHES = [
	{ query: 'inbox-test sourdough', date: '2026-11-01', found: false },
	{ query: 'inbox-test kanban', date: '2026-11-01', found: true },
	{
		query: 'inbox-test which <b>calendar</b> is best?',
		date: '2026-11-02',
		found: false,
		answer: {
			text: 'Two plugins show a calendar.',
			links: ['/plugins/calendar', '/plugins/full-calendar'],
			pressed: ['/plugins/calendar'],
			next: 'feedback'
		}
	},
	{
		query: 'inbox-test who won in 1954?',
		date: '2026-11-02',
		found: false,
		answer: { text: '', links: [], pressed: [], next: 'closed' }
	}
];

test.describe('Inbox', () => {
	test.skip(!folder, 'Needs REQUESTS_DIR');
	test.beforeAll(() => {
		mkdirSync(join(folder!, 'searches/kept'), { recursive: true });
		mkdirSync(join(folder!, 'requests/2026-11-03'), { recursive: true });
		writeFileSync(join(folder!, 'searches/kept/2026-11-02.json'), JSON.stringify(SEARCHES));
		writeFileSync(
			join(folder!, 'requests/2026-11-03/inbox-test.json'),
			JSON.stringify({ message: 'inbox-test message', from: 'agent', date: '2026-11-03' })
		);
		writeFileSync(join(folder!, 'requests/2026-11-03/odd.json'), '{}');
		writeFileSync(join(folder!, 'requests/2026-11-03/damaged.json'), 'inbox-test damaged');
		writeFileSync(join(folder!, 'searches/kept/2026-11-03.json'), 'inbox-test damaged');
	});
	test.afterAll(() => {
		for (const day of ['02', '03'])
			rmSync(join(folder!, `searches/kept/2026-11-${day}.json`), { force: true });
		rmSync(join(folder!, 'requests/2026-11-03'), { recursive: true, force: true });
	});

	test('a link only lets someone in until its last day', () => {
		const setup = { hash: createHash('sha256').update('code').digest('hex'), until: '2026-11-08' };
		expect(maySetUp('code', setup, '2026-11-08')).toBe(true);
		expect(maySetUp('code', setup, '2026-11-09')).toBe(false);
		expect(maySetUp('other', setup, '2026-11-08')).toBe(false);
		expect(maySetUp(undefined, setup, '2026-11-08')).toBe(false);
	});

	test('tells nothing to anyone without a key', async ({ request }) => {
		const unknown = 'f'.repeat(64);
		const hash = createHash('sha256').update(unknown).digest('hex');
		const tries: Array<[string, Record<string, string>]> = [
			['', {}],
			[`?key=${unknown}`, {}],
			['', { authorization: 'Bearer' }],
			['', { authorization: `Bearer ${unknown}` }],
			['', { authorization: 'Bearer ../requests/2026-11-03/inbox-test' }],
			['', { authorization: 'Bearer test-setup' }]
		];
		for (const [address, headers] of tries) {
			const response = await request.get(`/api/inbox${address}`, { headers });
			expect(response.status()).toBe(401);
			expect(await response.text()).not.toContain('inbox-test');
		}
		const saves = [
			{ data: { keyHash: hash }, status: 401 },
			{ data: { setup: 'wrong', keyHash: hash }, status: 401 },
			{ data: { setup: 'test-setup', keyHash: '../../elsewhere' }, status: 400 },
			{ data: { setup: 'test-setup' }, status: 400 }
		];
		for (const { data, status } of saves)
			expect((await request.post('/api/inbox', { data })).status()).toBe(status);
		expect(
			(await request.get('/api/inbox', { headers: { authorization: `Bearer ${unknown}` } })).status()
		).toBe(401);
	});

	test('one link opens everything, word for word, and keeps working', async ({ page, browser }) => {
		const addresses: string[] = [];
		page.on('request', (sent) => addresses.push(sent.url() + (sent.postData() ?? '')));
		await page.goto('/inbox#setup=test-setup');
		const entry = (text: string) => page.locator('[data-entry]', { hasText: text });

		await expect(entry('inbox-test message')).toContainText('from an agent');
		await expect(entry('sourdough')).toContainText('Found nothing');
		await expect(entry('inbox-test kanban')).not.toContainText('Found nothing');
		// Visitors' words are text, never a part of the page
		const asked = entry('which <b>calendar</b> is best?');
		await expect(asked).toContainText('Two plugins show a calendar.');
		await expect(asked.locator('li', { hasText: '/plugins/calendar' })).toContainText('Pressed');
		await expect(asked.locator('li', { hasText: '/plugins/full-calendar' })).not.toContainText('Pressed');
		await expect(asked).toContainText('Then opened the feedback form');
		await expect(entry('who won in 1954?')).toContainText('No answer');
		const words = await page.locator('[data-entry]').allInnerTexts();
		const at = (text: string) => words.findIndex((entry) => entry.includes(text));
		expect(at('inbox-test message')).toBeLessThan(at('calendar'));
		expect(at('calendar')).toBeLessThan(at('sourdough'));

		await page.getByRole('button', { name: 'Found nothing' }).click();
		await expect(entry('sourdough')).toBeVisible();
		await expect(entry('inbox-test kanban')).toHaveCount(0);

		// The key went nowhere, and only its hash is kept
		const key = new URL(page.url()).hash.replace('#key=', '');
		expect(key).toMatch(/^[0-9a-f]{64}$/);
		expect(addresses.filter((sent) => sent.split('#')[0].includes(key) || sent.includes(`"${key}`))).toEqual([]);
		expect(addresses.filter((sent) => sent.includes('plausible.io/api'))).toEqual([]);
		const kept = readdirSync(join(folder!, 'inbox-keys'));
		expect(kept).toContain(`${createHash('sha256').update(key).digest('hex')}.json`);
		expect(kept.join()).not.toContain(key);

		// The same link again makes no second key, and the page's own address opens it elsewhere
		await page.goto('/privacy');
		await page.goto('/inbox#setup=run-out');
		await expect(entry('inbox-test message')).toBeVisible();
		const other = await (await browser.newContext()).newPage();
		await other.goto(`/inbox#key=${key}`);
		await expect(other.getByText('inbox-test message')).toBeVisible();

		// Without its file the key is worth nothing, and a new link lets the browser in again
		rmSync(join(folder!, `inbox-keys/${createHash('sha256').update(key).digest('hex')}.json`));
		await page.goto('/privacy');
		await page.goto(`/inbox#key=${key}`);
		await expect(page.getByText('only for the people who run Observatory')).toBeVisible();
		await page.goto('/privacy');
		await page.evaluate((old) => localStorage.setItem('inbox-key', old), key);
		await page.goto('/inbox#setup=test-setup');
		await expect(entry('inbox-test message')).toBeVisible();
	});

	test('shows a stranger nothing', async ({ page }) => {
		for (const hash of ['', '#setup=wrong', `#key=${'f'.repeat(64)}`]) {
			await page.goto('/privacy');
			await page.goto(`/inbox${hash}`);
			await expect(page.getByText('only for the people who run Observatory')).toBeVisible();
			await expect(page.locator('[data-entry]')).toHaveCount(0);
		}
		await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
	});
});
