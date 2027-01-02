import { test, expect } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { createServer } from 'http';
import { join } from 'path';
import { sortOut } from '../keeper/lib/searches/check';
import { looksPrivate } from '../keeper/lib/searches/private';
import { KNOWN, weekLeader } from './listed';

// Start the site with the same settings as in .github/workflows/check.yml, and set them here too
const { REQUESTS_DIR: folder, CRON_SECRET: secret, AI_GATEWAY_URL: gateway } = process.env;

function savedFiles(name: string) {
	const root = join(folder!, 'searches', name);
	if (!existsSync(root)) return [];
	return (readdirSync(root, { recursive: true }) as string[])
		.filter((file) => file.endsWith('.json'))
		.map((file) => JSON.parse(readFileSync(join(root, file), 'utf-8')));
}

const today = () => new Date().toISOString().slice(0, 10);

test.describe('Saved searches', () => {
	test('never saves email addresses, links or phone numbers', () => {
		for (const text of [
			'someone@example.com',
			'write to me @someone',
			'https://example.com/a',
			'www.example.com',
			'example.com/my-page',
			'call 070-123 45 67',
			'+1 (555) 010-9999'
		]) {
			expect(looksPrivate(text), text).toBe(true);
		}
		for (const text of [
			'draw.io',
			'plan my week',
			'top 100 plugins 2026',
			'what the hell',
			'日历'
		]) {
			expect(looksPrivate(text), text).toBe(false);
		}
	});

	test('deletes what the check calls private, and what it forgot', () => {
		const searches = ['zettelkasten', 'somebody private', 'kanban', 'forgotten'].map((query) => ({
			query,
			date: '2026-12-24',
			found: query !== 'zettelkasten'
		}));
		const { kept, notes } = sortOut(
			searches,
			{
				checks: [
					{ n: 0, private: false },
					{ n: 1, private: true },
					{ n: 2, private: false }
				],
				wants: [{ need: 'a board', searches: 1 }]
			},
			'2026-12-28'
		);
		expect(kept.map(({ query }) => query)).toEqual(['zettelkasten', 'kanban']);
		expect(notes).toMatchObject({ saved: 2, deleted: 2, notFound: 1 });
	});

	test('deletes a search that is called private even once', () => {
		const searches = ['kanban', 'dataview'].map((query) => ({
			query,
			date: '2026-12-24',
			found: true
		}));
		const checks = [
			{ n: 0, private: true },
			{ n: 0, private: false },
			{ n: 1, private: false },
			{ n: 1, private: true }
		];
		expect(sortOut(searches, { checks, wants: [] }, '2026-12-28').kept).toEqual([]);
	});

	test('leaves out notes that repeat a deleted search', () => {
		const searches = ['notes about Karen', 'notes on books', '王伟'].map((query) => ({
			query,
			date: '2026-12-24',
			found: true
		}));
		const { notes } = sortOut(
			searches,
			{
				checks: [
					{ n: 0, private: true },
					{ n: 1, private: false },
					{ n: 2, private: true }
				],
				wants: [
					{ need: "keep Karen's papers", searches: 1 },
					{ need: 'write to 王伟', searches: 1 },
					{ need: 'mail someone@example.com', searches: 1 },
					{ need: 'take notes on books', searches: 1 }
				]
			},
			'2026-12-28'
		);
		expect(notes.wants.map(({ need }) => need)).toEqual(['take notes on books']);
	});

	test('the plugins page keeps typed words out of addresses, and saves them', async ({ page }) => {
		test.skip(!folder, 'REQUESTS_DIR is not set');
		rmSync(join(folder!, 'searches'), { recursive: true, force: true });
		const addresses: string[] = [];
		page.on('request', (r) => addresses.push(r.url().split('#')[0], r.headers().referer ?? ''));
		await page.goto('/plugins', { waitUntil: 'networkidle' });
		const input = page.getByRole('main').getByPlaceholder('Search plugins...');
		await input.fill('kanban');
		await expect(page.locator('tbody tr').first()).toContainText('Kanban');
		await expect(page).toHaveURL('/plugins#search=kanban&direction=desc&page=1');

		// A link to the search, and a way back to the whole list
		await page.reload({ waitUntil: 'networkidle' });
		await expect(page.locator('tbody tr').first()).toContainText('Kanban');
		await expect(input).toHaveValue('kanban');
		await input.fill('');
		await expect(page.locator('tbody tr').first()).toContainText(weekLeader);

		expect(addresses.filter((url) => url.includes('kanban') && !url.includes('/plugins/'))).toEqual(
			[]
		);
		expect(savedFiles('new').flat()).toEqual([{ query: 'kanban', date: today(), found: true }]);
	});

	test('saves a finished search once, with nothing about the person', async ({ page }) => {
		test.skip(!folder, 'REQUESTS_DIR is not set');
		rmSync(join(folder!, 'searches'), { recursive: true, force: true });
		await page.goto('/guides/dataview-datacore-or-bases', { waitUntil: 'networkidle' });
		const input = page.getByRole('main').getByLabel('Search or ask');
		const options = page.getByRole('main').getByRole('option');

		// Slow enough that "kan" and others have results on the way
		await input.pressSequentially('kanban', { delay: 300 });
		await expect(options.first()).toContainText('Kanban');
		await page.waitForTimeout(500);
		expect(savedFiles('new')).toEqual([]);

		await input.fill('');
		await expect
			.poll(() => savedFiles('new').flat())
			.toEqual([{ query: 'kanban', date: today(), found: true }]);

		await input.fill('someone@example.com');
		await expect(page.getByText('“someone@example.com”')).toBeVisible();
		await input.fill('what the hell');
		await expect(page.getByText('Nothing really matches that')).toBeVisible();
		await page.goto('/privacy');
		await expect
			.poll(() =>
				savedFiles('new')
					.flat()
					.map(({ query, found }) => `${query}: ${found}`)
					.sort()
			)
			.toEqual(['kanban: true', 'what the hell: false']);
	});

	test('the weekly check deletes private searches and keeps the rest', async ({ request }) => {
		test.skip(!folder || !secret || !gateway, 'The settings for the check are not set');
		expect((await request.get('/api/searches/check')).status()).toBe(401);
		const wrong = { authorization: 'Bearer wrong' };
		expect((await request.get('/api/searches/check', { headers: wrong })).status()).toBe(401);

		const known = KNOWN.name.toLowerCase();
		const root = join(folder!, 'searches');
		rmSync(root, { recursive: true, force: true });
		mkdirSync(join(root, 'new'), { recursive: true });
		const save = (date: string, queries: string[]) =>
			writeFileSync(
				join(root, 'new', `${date}.json`),
				JSON.stringify(queries.map((query) => ({ query, date, found: query === known })))
			);
		save('2026-12-01', [known, 'my divorce']);
		save('2026-12-02', ['xqzzv']);
		// Today's file may still change, so it has to wait
		save(today(), ['later']);

		const messages = join(folder!, 'requests', '2026-12-03');
		mkdirSync(messages, { recursive: true });
		for (const name of ['a', 'b']) writeFileSync(join(messages, `${name}.json`), '{}');

		// Stands in for the AI provider
		let works = false;
		const provider = createServer(async (req, res) => {
			let body = '';
			for await (const chunk of req) body += chunk;
			if (!works) return res.writeHead(402).end('{}');
			const { messages, providerOptions } = JSON.parse(body);
			expect(providerOptions.gateway.zeroDataRetention).toBe(true);
			const searches = JSON.parse(messages[0].content);
			expect(searches.find((s: { text: string }) => s.text === known).knownAs).toBe(
				`${KNOWN.name} by ${KNOWN.author}, also called ${KNOWN.maker}`
			);
			const checks = searches.map((s: { n: number; text: string }) => ({
				n: s.n,
				private: s.text === 'my divorce'
			}));
			const text = JSON.stringify({ checks, wants: [{ need: 'query notes', searches: 1 }] });
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text }] }));
		}).listen(Number(new URL(gateway!).port));

		try {
			const run = () =>
				request.get('/api/searches/check', { headers: { authorization: `Bearer ${secret}` } });
			// When the provider refuses, nothing is kept and nothing is lost
			expect((await run()).status()).toBe(500);
			expect(savedFiles('new')).toHaveLength(3);
			expect(savedFiles('kept')).toEqual([]);
			// Anyone can open it, so it says nothing about the searches themselves
			const status = async () => (await request.get('/api/searches/status')).json();
			expect(await status()).toEqual({
				ok: false,
				problem: 'searches older than 8 days wait for their check',
				lastCheck: null
			});

			works = true;
			expect(await (await run()).json()).toEqual({ saved: 2, deleted: 1, sent: true });
			expect(savedFiles('new').flat()).toMatchObject([{ query: 'later' }]);
			expect(
				savedFiles('kept')
					.flat()
					.map(({ query }) => query)
			).toEqual([known, 'xqzzv']);
			expect(savedFiles('notes')[0]).toMatchObject({
				saved: 2,
				deleted: 1,
				notFound: 1,
				wants: [{ need: 'query notes', searches: 1 }],
				asked: { people: expect.any(Number), agents: expect.any(Number) },
				messages: { '2026-12-03': 2 }
			});
			// Anyone can use this address, and only the real notes may reach the site's log
			const send = (data: unknown) => request.post('/api/searches/notes', { data });
			const [notes] = savedFiles('notes');
			expect((await send(notes)).status()).toBe(200);
			const changed = await send({ ...notes, saved: 3 });
			expect(changed.status()).toBe(403);
			// The site's own words, which show that the keeper didn't answer directly
			expect(await changed.json()).toEqual({ message: 'Only our weekly check can send its notes' });
			expect((await send([])).status()).toBe(403);
			expect(await status()).toEqual({ ok: true, problem: null, lastCheck: today() });
		} finally {
			provider.close();
		}
	});
});
