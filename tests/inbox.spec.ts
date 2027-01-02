import { test, expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

// Start the site with the same settings as in .github/actions/built-site/action.yml
const folder = process.env.REQUESTS_DIR;
const KEEPER = `${process.env.KEEPER_URL || 'http://localhost:5181'}/api/inbox`;

// Long ago, so that no other test touches them
const SEARCHES = [
	{ query: 'inbox-test damaged', date: 'inbox-test damaged', found: false },
	{ query: 'inbox-test\tww\u200bw.example.com me@example.com \u202eright\u200b', date: '2026-11-01', found: true },
	{ query: 'inbox-test sourdough', date: '2026-11-01', found: false },
	{
		query: 'inbox-test `$= evil()` ![[x]] #tag\n```dataviewjs',
		date: '2026-11-02',
		found: false,
		answer: {
			text: 'Two plugins show a calendar.',
			links: ['/plugins/calendar', '/plugins/full-calendar'],
			pressed: ['/plugins/calendar'],
			next: 'feedback'
		}
	}
];

test.describe('Inbox', () => {
	test.skip(!folder, 'Needs REQUESTS_DIR');
	test.beforeAll(() => {
		mkdirSync(join(folder!, 'searches/kept'), { recursive: true });
		mkdirSync(join(folder!, 'requests/2026-11-03'), { recursive: true });
		const message = { message: 'inbox-test message', from: 'agent', date: '2026-11-03' };
		const files = {
			'searches/kept/2026-11-02.json': JSON.stringify(SEARCHES),
			'searches/kept/2026-11-03.json': 'inbox-test damaged',
			'requests/2026-11-03/inbox-test.json': JSON.stringify(message),
			'requests/2026-11-03/damaged.json': 'inbox-test damaged'
		};
		for (const [name, text] of Object.entries(files)) writeFileSync(join(folder!, name), text);
	});
	test.afterAll(() => {
		for (const day of ['02', '03'])
			rmSync(join(folder!, `searches/kept/2026-11-${day}.json`), { force: true });
		rmSync(join(folder!, 'requests/2026-11-03'), { recursive: true, force: true });
	});

	test('only the one key opens it', async ({ request }) => {
		const tries: Array<[string, Record<string, string>]> = [
			['', {}],
			['?key=test-key', {}],
			['', { authorization: 'Bearer' }],
			['', { authorization: 'Bearer other' }],
			['', { authorization: `Bearer ${process.env.INBOX_KEY_HASH}` }]
		];
		for (const [address, headers] of tries) {
			const response = await request.get(KEEPER + address, { headers });
			expect(response.status()).toBe(401);
			expect(await response.text()).not.toContain('inbox-test');
		}
		const response = await request.get(KEEPER, { headers: { authorization: 'Bearer test-key' } });
		expect(response.headers()['cache-control']).toBe('private, no-store');
		expect((await response.json()).messages[0].message).toBeTruthy();
	});

	test('the site has no page or address for it', async ({ request }) => {
		const headers = { authorization: 'Bearer test-key' };
		for (const address of ['/inbox', '/api/inbox'])
			expect((await request.get(address, { headers })).status()).toBe(404);
	});

	test('the notes hold the exact words, and nothing in them can run', () => {
		const notes = mkdtempSync(join(tmpdir(), 'inbox-'));
		const env = { ...process.env, INBOX_ADDRESS: KEEPER, INBOX_KEY: 'test-key' };
		const save = () =>
			execFileSync('python3', ['scripts/inbox/save.py', 'run', notes], { env, encoding: 'utf-8' });
		const log = save();
		expect(log).toContain('Left out 1 damaged');
		expect(log).not.toContain('inbox-test');
		const read = (name: string) => readFileSync(join(notes, name), 'utf-8');
		expect(read('Searches.md')).toContain('sourdough **(found nothing)**');
		expect(read('Messages.md')).toContain('From an agent: inbox\\-test message');
		expect(read('Searches.md')).toContain('test www\\.example.com me\\@example.com right\n');
		const asked = read('Questions to our agent.md');
		expect(asked).toContain('/plugins/calendar **(pressed)**, /plugins/full\\-calendar');
		expect(asked).toContain('\\`\\$\\= evil\\(\\)\\` \\!\\[\\[x\\]\\] \\#tag / \\`\\`\\`dataviewjs');

		// What the store deleted leaves the notes too
		rmSync(join(folder!, 'requests/2026-11-03/inbox-test.json'));
		save();
		expect(read('Messages.md')).not.toContain('inbox\\-test');
		rmSync(notes, { recursive: true });
	});

	test('a failed run never writes down the key', () => {
		const home = mkdtempSync(join(tmpdir(), 'inbox-'));
		writeFileSync(join(home, '.curlrc'), 'verbose\nshow-error\n');
		const env = { ...process.env, HOME: home, INBOX_ADDRESS: KEEPER, INBOX_KEY: 'wrong-key' };
		const { status, stdout, stderr } = spawnSync(
			'python3',
			['scripts/inbox/save.py', 'run', join(home, 'notes')],
			{ env, encoding: 'utf-8' }
		);
		expect(status).toBe(1);
		expect(stdout + stderr).toBe('Could not fetch the entries (curl stopped with 22)\n');
		rmSync(home, { recursive: true });
	});
});
