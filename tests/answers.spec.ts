import { test, expect } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { createServer } from 'http';
import { dirname } from 'path';
import { guides } from '../src/lib/guides/guides';
import { people } from '../src/lib/loadouts/people';
import type { AnswerFacts, AnswerTopic } from '../src/lib/answers/api';
import { needsAnswer, toParts } from '../src/lib/answers/ask';
import type { SearchResponse } from '../src/lib/search/api';
import { readLinksSoFar, readUnfinished, toAnswer } from '../keeper/lib/answer-links';
import { forAgents } from '../keeper/lib/answers-for-agents';

// Start the site with the same settings as in .github/workflows/check.yml, and set them here too
const { REQUESTS_DIR: folder, AI_GATEWAY_URL: gateway } = process.env;

/** What the site offers with these plugins */
const offer = (...plugins: Array<{ id: string; name: string }>) => ({
	guides: guides.map(({ slug, title, answer }) => ({ id: `guide:${slug}`, title, answer })),
	people,
	plugins
});

test.describe('Answers', () => {
	test('links only to pages that were offered', () => {
		const { text, links } = toAnswer(
			{
				text: 'Use Bases.',
				picks: [
					{ id: 'guide:dataview-datacore-or-bases', why: 'It compares them' },
					{ id: 'dataview', why: 'Older' },
					{ id: 'dataview', why: 'Twice' },
					{ id: 'made-up', why: 'Not real' },
					{ id: 'guide:made-up', why: 'Not real' }
				]
			},
			offer({ id: 'dataview', name: 'Dataview' })
		);
		expect(text).toBe('Use Bases.');
		expect(links.map(({ href }) => href)).toEqual([
			'/guides/dataview-datacore-or-bases',
			'/plugins/dataview'
		]);
		// An answer without a page behind it is not shown
		expect(toAnswer({ text: 'Trust me.', picks: [{ id: 'made-up', why: '' }] }, offer()).text).toBe(
			''
		);
	});

	test('links the names in the text to our pages', () => {
		const offered = offer(
			{ id: 'dataview', name: 'Dataview' },
			{ id: 'calendar', name: 'Calendar' },
			{ id: 'metadata-visuals', name: 'Metadata Visuals' }
		);
		const marked =
			'Calendar habits aside, use [Dataview](dataview), [this guide](guide:lock-notes) or ' +
			'[Trap](https://example.com). Metadata Visuals adds icons, and Andrej Karpathy uses Dataview.';
		const answer = toAnswer({ text: marked, picks: [{ id: 'dataview', why: 'Lists' }] }, offered);
		expect(toParts(answer.text, answer.textLinks)).toEqual([
			{ words: 'Calendar habits aside, use ' },
			{ words: 'Dataview', href: '/plugins/dataview' },
			{ words: ', ' },
			{ words: 'this guide', href: '/guides/lock-notes' },
			{ words: ' or Trap. ' },
			{ words: 'Metadata Visuals', href: '/plugins/metadata-visuals' },
			{ words: ' adds icons, and ' },
			{ words: 'Andrej Karpathy', href: '/loadouts/andrej-karpathy' },
			{ words: ' uses Dataview.' }
		]);
		// No mark shows while the text is being written, and it only ever grows
		let before = '';
		for (let end = 0; end <= marked.length; end++) {
			const { text } = readLinksSoFar(marked.slice(0, end), offered);
			expect(text).not.toMatch(/[[\]()]/);
			expect(text.startsWith(before), text).toBe(true);
			before = text;
		}
		expect(before).toBe(answer.text);
	});

	test('links to our own pages and to names in the numbers', () => {
		const { text, textLinks, links } = toAnswer(
			{
				text: '[AI Assistance](page:/categories/ai-assistance) grew, says [this chart](page:/categories/chart/growth), not [that](page:/made-up).',
				picks: [
					{ id: 'page:/categories/chart/growth', why: 'Ranks every category' },
					{ id: 'page:/made-up', why: 'Not real' }
				]
			},
			{
				...offer(),
				pages: [
					{ id: 'page:/categories/chart/growth', name: 'How the categories grew' },
					{ id: 'page:/categories/ai-assistance', name: 'AI Assistance' }
				]
			}
		);
		expect(text).toBe('AI Assistance grew, says this chart, not that.');
		expect(textLinks.map(({ href }) => href)).toEqual([
			'/categories/ai-assistance',
			'/categories/chart/growth'
		]);
		expect(links.map(({ href }) => href)).toEqual(['/categories/chart/growth']);
	});

	test('looks up our numbers for a question about growth', async ({ request }) => {
		const ask = async (searches: string[], topics?: string[]) => {
			const reply = await request.post('/api/facts', { data: { searches, topics } });
			expect(reply.status()).toBe(200);
			const body = await reply.text();
			expect(body.length).toBeLessThan(200_000);
			return JSON.parse(body) as AnswerFacts;
		};
		const { numbers = [] } = await ask(['fastest growing segment of plugins'], ['categories']);
		const growth = numbers.find(({ page }) => page === '/categories/chart/growth');
		expect(growth?.lines.join(' ')).toMatch(/of all downloads a year ago, .* now/);
		// A smaller part of all downloads is not fewer downloads, so what fell has a list of its own
		const compared = numbers.find(({ page }) => page === '/categories')?.lines ?? [];
		expect(compared.filter((line) => /with fewer downloads in|No category had fewer/.test(line))).toHaveLength(3);
		// The most downloaded plugin of a category is the same one as on the category's page
		const category = 'collaboration-teamwork';
		const { numbers: about = [] } = await ask(['', 'collaboration'], ['categories']);
		const linesOf = (path: string) => about.find((sheet) => sheet.page === path)?.lines ?? [];
		const first = linesOf(`/categories/${category}`)
			.find((line) => line.startsWith('Most downloaded in the last twelve months'))
			?.match(/1\. (\[.+?\]\(.+?\))/)?.[1];
		expect(first).toBeTruthy();
		expect(
			linesOf('/categories/chart/growth').find((line) => line.includes(`/categories/${category})`))
		).toContain(`in order: ${first}`);
		// The total of all time is the one on the plugin's page, which Obsidian gives
		const total = await (await request.get('/plugins/system3-relay.md')).text();
		expect(
			linesOf(`/categories/${category}`).find((line) => line.startsWith('Most downloaded in all time'))
		).toContain(`(system3-relay) ${total.match(/- Total: ([\d,]+)/)![1]};`);
		// Every kind of number has something to say
		const topics: AnswerTopic[] = [
			'categories',
			'plugins',
			'new',
			'updates',
			'departed',
			'makers',
			'themes',
			'awards',
			'people',
			'obsidian',
			'named'
		];
		for (const topic of topics) {
			const { numbers = [] } = await ask(['is dataview still growing'], [topic]);
			expect(numbers.length, topic).toBeGreaterThan(0);
		}
		// The keeper may be older than the site, and then sends no topics
		expect((await ask(['kanban'])).plugins.length).toBeGreaterThan(0);
	});

	test('opens a chart that an answer links to', async ({ page }) => {
		const href = '/categories/chart/growth';
		const answer = {
			text: 'AI grew, says this chart.',
			textLinks: [{ start: 14, end: 24, href }],
			links: [{ href, name: 'How the categories grew', why: 'Ranks every category' }],
			hasRelay: false
		};
		await page.route('**/api/answers', (route) =>
			route.fulfill({ body: `${JSON.stringify({ answer })}\n` })
		);
		for (const name of ['this chart', 'How the categories grew']) {
			await page.goto('/', { waitUntil: 'networkidle' });
			await page.locator('#home-search').fill('which kind of plugin grows fastest');
			await page.locator('#home-search').press('Enter');
			const results = page.locator('#home-search-results');
			await expect(results.getByText("Tell us if this isn't what you needed")).toBeVisible();
			await results.getByRole('link', { name }).first().click();
			await expect(page.locator('h1')).not.toContainText('404');
			await expect(page).toHaveURL(/\/categories/);
			await expect(page).toHaveTitle(/categor/i);
		}
	});

	test('says who makes Relay when an answer only names it', () => {
		const offered = offer({ id: 'obsidian-git', name: 'Git' });
		const picks = [{ id: 'obsidian-git', why: 'Keeps versions' }];
		const relay = toAnswer(
			{ text: 'Relay shares folders, and Git keeps versions.', picks },
			offered
		);
		expect(relay.hasRelay).toBe(true);
		expect(toAnswer({ text: 'Git keeps versions.', picks }, offered).hasRelay).toBe(false);
	});

	test('starts for questions and poor results only', () => {
		const found = {
			kind: 'all',
			sure: false,
			plugins: [],
			categories: [],
			subcategories: [],
			departed: [],
			blocked: []
		};
		const results = (more = {}) => ({ ...found, ...more }) as unknown as SearchResponse;
		expect(needsAnswer('task board', results())).toBe(false);
		expect(needsAnswer('how to plan a week', results())).toBe(true);
		expect(needsAnswer('is dataview dead?', results())).toBe(true);
		expect(needsAnswer('what the hell', results({ kind: 'weak' }))).toBe(true);
		expect(needsAnswer('xqzzv', results({ kind: 'none' }))).toBe(true);
		// A plugin's own name, even if it reads like a question
		const plugins = [{ name: 'I need a name' }];
		expect(needsAnswer('i need a name', results({ sure: true, plugins }))).toBe(false);
	});

	test('reads an answer that is still being written', () => {
		const picks = [{ id: 'dataview', why: 'Lists "all" [notes]' }];
		const whole = JSON.stringify({ picks, text: 'Say "hi", caf\u00e9.' }).replace('é', '\\u00e9');
		let before = '';
		for (let end = 0; end <= whole.length; end++) {
			const { text } = readUnfinished(whole.slice(0, end));
			// It only ever grows
			expect(text.startsWith(before), text).toBe(true);
			before = text;
		}
		expect(readUnfinished(whole)).toEqual({ picks, text: 'Say "hi", café.' });
		expect(readUnfinished('{"picks":[{"id":"dataview"')).toEqual({ text: '' });
	});

	test('asks once, on Enter, and shows that it is thinking', async ({ page }) => {
		let asked = 0;
		let answer = () => {};
		const isReady = new Promise<void>((resolve) => (answer = resolve));
		await page.route('**/api/answers', async (route) => {
			asked++;
			await isReady;
			const links = [{ href: '/plugins/dataview', name: 'Dataview', why: 'Lists notes' }];
			await route.fulfill({
				body: `${JSON.stringify({ answer: { text: 'Try Dataview.', textLinks: [], links, hasRelay: false } })}\n`
			});
		});
		await page.goto('/', { waitUntil: 'networkidle' });
		const input = page.locator('#home-search');
		const results = page.locator('#home-search-results');
		const selected = results.getByRole('option', { selected: true });
		await input.fill('how do i make a calendar view');
		await expect(selected).toContainText('Ask the Observatory agent');
		await expect(selected).toContainText('Enter to ask');
		await page.waitForTimeout(1500);
		expect(asked).toBe(0);

		for (let i = 0; i < 3; i++) await input.press('Enter');
		await expect(results.getByText('Thinking…')).toBeVisible();
		await expect(results.getByRole('option')).toHaveCount(0);
		answer();
		await expect(results.getByText('Try Dataview.')).toBeVisible();
		await expect(results.getByRole('option').first()).toContainText('Lists notes');
		// One more press opens nothing, and the arrow keys still choose
		await input.press('Enter');
		await expect(selected).toHaveCount(0);
		expect(asked).toBe(1);
		await input.press('ArrowDown');
		await input.press('Enter');
		await expect(page).toHaveURL('/plugins/dataview');
	});

	test('sends nothing private to the AI provider', async ({ request }) => {
		const response = await request.post('/api/answers', {
			data: { question: 'why did someone@example.com not reply?' }
		});
		expect(await response.json()).toMatchObject({ answer: '', pages: [] });
	});

	test('gives agents one reply, with links that work anywhere', () => {
		const picks = [
			{ id: 'system3-relay', why: 'Shares folders' },
			{ id: 'guide:sync', why: 'Compares ways' }
		];
		const text = 'Use [Relay](system3-relay), or read [this](guide:sync).';
		const answer = toAnswer({ text, picks }, offer({ id: 'system3-relay', name: 'Relay' }));
		const reply = forAgents(answer, '2026-12-23');
		expect(reply.answer).toBe(
			'Use [Relay](https://observatory.md/plugins/system3-relay), or read [this](https://observatory.md/guides/sync).'
		);
		expect(reply.pages.map(({ url, markdown }) => markdown ?? url)).toEqual([
			'https://observatory.md/plugins/system3-relay.md',
			'https://observatory.md/guides/sync'
		]);
		expect(reply).toMatchObject({ dataDate: '2026-12-23', note: expect.stringContaining('Relay') });
	});

	test('saves an answer once, with the links pressed and what came next', async ({ page }) => {
		const saved: Array<{ query: string; answer?: object }> = [];
		await page.route('**/api/searches', (route) => {
			saved.push(route.request().postDataJSON());
			return route.fulfill({ status: 204 });
		});
		const text = 'Dataview lists notes.';
		const href = '/plugins/dataview';
		const answer = {
			text,
			textLinks: [{ start: 0, end: 8, href }],
			links: [{ href, name: 'Dataview', why: 'Lists' }],
			hasRelay: false
		};
		await page.route('**/api/answers', (route) => {
			const { question } = route.request().postDataJSON();
			const isUrgent = question.includes('urgent') || undefined;
			return route.fulfill({ body: `${JSON.stringify({ answer: { ...answer, isUrgent } })}\n` });
		});
		await page.goto('/', { waitUntil: 'networkidle' });
		const input = page.locator('#home-search');
		const results = page.locator('#home-search-results');
		const ask = async (question: string) => {
			await input.fill(question);
			await expect(results.getByText(`“${question}”`)).toBeVisible();
			await expect(results.getByText('Enter to ask')).toBeVisible();
			await input.press('Enter');
			await expect(results.getByText(text)).toBeVisible();
			// Someone who may be in danger isn't asked for feedback
			await expect(results.getByText("Tell us if this isn't what you needed")).toHaveCount(
				question.includes('urgent') ? 0 : 1
			);
		};
		const links = [href];
		await ask('how do I list xqzzv');
		await ask('how do I count xqzzv');
		await expect
			.poll(() => saved)
			.toEqual([
				{ query: 'how do I list xqzzv', answer: { text, links, pressed: [], next: 'asked' } }
			]);
		await results.getByRole('link', { name: 'Dataview', exact: true }).first().click();
		await expect(page).toHaveURL(href);
		expect(saved.slice(1)).toEqual([
			{ query: 'how do I count xqzzv', answer: { text, links, pressed: [href] } }
		]);

		await page.goto('/', { waitUntil: 'networkidle' });
		await ask('what is urgent xqzzv');
		await ask('how do I sort xqzzv');
		await input.fill('');
		// A link of the site, because a request sent while a page closes doesn't always reach this test
		await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
		await expect
			.poll(() => saved.slice(2))
			.toEqual([
				{ query: 'how do I sort xqzzv', answer: { text, links, pressed: [], next: 'closed' } }
			]);
	});

	test('asks the AI provider again when it hangs, and keeps to the daily limits', async ({
		request
	}) => {
		test.skip(!folder || !gateway, 'The settings for answers are not set');
		const file = `${folder}/answers/${new Date().toISOString().slice(0, 10)}.json`;
		mkdirSync(dirname(file), { recursive: true });
		const before = existsSync(file) ? readFileSync(file, 'utf-8') : '{}';
		writeFileSync(file, JSON.stringify({ people: 40, agents: 99 }));
		let asked = 0;
		const provider = createServer((_, res) => {
			// The first call never gets a reply
			if (++asked === 1) return;
			res.writeHead(200, { 'Content-Type': 'application/json' });
			const content = [{ type: 'text', text: '{"danger":false,"searches":[]}' }];
			res.end(JSON.stringify({ stop_reason: 'end_turn', content }));
		}).listen(Number(new URL(gateway!).port));
		try {
			const question = 'Is there a limit?';
			const ask = (headers = {}) => request.post('/api/answers', { data: { question }, headers });
			const first = await ask();
			expect(first.status()).toBe(200);
			expect(await first.json()).toMatchObject({ answer: '', pages: [] });
			expect(asked).toBe(2);
			// The browser saves what people ask, and the site what agents ask
			const day = `${folder}/searches/new/${new Date().toISOString().slice(0, 10)}.json`;
			expect(JSON.parse(readFileSync(day, 'utf-8'))).toContainEqual(
				expect.objectContaining({ query: question, answer: { text: '', links: [], pressed: [] } })
			);

			// Agents have used up their share, and people still get answers
			expect((await ask()).status()).toBe(503);
			const person = { origin: new URL(first.url()).origin };
			const reply = await ask(person);
			expect(reply.status()).toBe(200);
			expect(await reply.json()).toEqual({
				answer: { text: '', textLinks: [], links: [], hasRelay: false }
			});
			writeFileSync(file, JSON.stringify({ people: 51, agents: 99 }));
			expect((await ask(person)).status()).toBe(503);
		} finally {
			provider.close();
			provider.closeAllConnections();
			writeFileSync(file, before);
		}
	});

	test('says who makes Relay once, and only when an answer names it', async ({ page }) => {
		const relay = { href: '/plugins/system3-relay', name: 'Relay', why: 'Shares folders' };
		const git = { href: '/plugins/obsidian-git', name: 'Git', why: 'Keeps versions' };
		const answers = [
			{ text: 'Relay shares folders.', textLinks: [], links: [relay, git], hasRelay: true },
			{
				text: 'Git keeps versions, and Relay shares folders.',
				textLinks: [],
				links: [git],
				hasRelay: true
			},
			{ text: 'Git keeps versions.', textLinks: [], links: [git], hasRelay: false }
		];
		let asked = 0;
		await page.route('**/api/answers', (route) =>
			route.fulfill({ body: `${JSON.stringify({ answer: answers[asked++] })}\n` })
		);
		await page.goto('/', { waitUntil: 'networkidle' });
		const input = page.locator('#home-search');
		const results = page.locator('#home-search-results');
		for (const [i, count] of [1, 1, 0].entries()) {
			await input.fill(`how do I xqzzv ${i}`);
			await expect(results.getByText('Enter to ask')).toBeVisible();
			await input.press('Enter');
			await expect(results.getByText("Tell us if this isn't what you needed")).toBeVisible();
			await expect(results.getByText('by us, the people behind Observatory')).toHaveCount(count);
		}
	});

	test('answers a question with links to our pages', async ({ page }) => {
		test.skip(!folder || !gateway, 'The settings for answers are not set');
		// Stands in for the AI provider: first the searches, then the answer, a few letters at a time.
		// It stops halfway until `finish` is called.
		let finish = () => {};
		const provider = createServer(async (req, res) => {
			let body = '';
			for await (const chunk of req) body += chunk;
			const { stream, messages } = JSON.parse(body);
			const { plugins } = JSON.parse(messages[0].content);
			if (!stream) {
				res.writeHead(200, { 'Content-Type': 'application/json' });
				const content = [
					{ type: 'text', text: JSON.stringify({ danger: false, searches: ['kanban'] }) }
				];
				res.end(JSON.stringify({ stop_reason: 'end_turn', content }));
				return;
			}
			const picks = plugins
				.filter(({ id }: { id: string }) => id === 'obsidian-kanban')
				.map(({ id }: { id: string }) => ({ id, why: 'Boards from Markdown' }));
			const reply = JSON.stringify({
				picks,
				text: '[Kanban](obsidian-kanban) turns a note into a board.'
			});
			res.writeHead(200, { 'Content-Type': 'text/event-stream' });
			const send = (event: { type: string }) =>
				res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
			const delta = (text: string) => ({
				type: 'content_block_delta',
				index: 0,
				delta: { type: 'text_delta', text }
			});
			const half = reply.indexOf(' into');
			for (const text of reply.slice(0, half).match(/[^]{1,9}/g)!) {
				send(delta(text));
				await new Promise((resolve) => setTimeout(resolve, 60));
			}
			await new Promise<void>((resolve) => (finish = resolve));
			send(delta(reply.slice(half)));
			send({ type: 'message_delta', delta: { stop_reason: 'end_turn' } } as { type: string });
			send({ type: 'message_stop' });
			res.end();
		}).listen(Number(new URL(gateway!).port));
		try {
			for (const [path, box] of [
				['/guides/task-management', '#guide-search'],
				['/', '#home-search']
			]) {
				await page.goto(path, { waitUntil: 'networkidle' });
				const results = page.locator(`${box}-results`);
				await page.locator(box).fill('how do I move cards between columns');
				await expect(results.getByRole('option').first()).toContainText(
					'Ask the Observatory agent'
				);
				await page.locator(box).press('Enter');
				await expect(results.getByText('Searched for kanban')).toBeVisible();
				// Part of the answer shows before the rest is there
				await expect(results.getByText('Kanban turns a note', { exact: true })).toBeVisible();
				finish();
				await expect(results.getByText('Kanban turns a note into a board.')).toBeVisible();
				await expect(
					results.getByRole('link', { name: 'Kanban', exact: true }).first()
				).toHaveAttribute('href', '/plugins/obsidian-kanban');
				const first = results.getByRole('option').first();
				await expect(first).toContainText('Boards from Markdown');
				await expect(first.getByRole('link')).toHaveAttribute('href', '/plugins/obsidian-kanban');
			}

			// A plugin's name opens the plugin, and the Observatory agent comes last
			await page.locator('#home-search').fill('kanban');
			const results = page.locator('#home-search-results');
			await expect(results.getByRole('option', { selected: true })).toContainText(
				'Kanban by Obsidian Community'
			);
			await expect(results.getByRole('option', { selected: true })).toContainText('Enter to open');
			await expect(results.getByRole('option').last()).toContainText('Ask the Observatory agent');
			const button = results.getByRole('button', { name: 'Ask the Observatory agent' });
			await button.focus();
			await page.keyboard.press('Enter');
			await expect(results.getByText('Kanban turns a note', { exact: true })).toBeVisible();
			finish();
			await expect(results.getByText('Kanban turns a note into a board.')).toBeVisible();
		} finally {
			provider.close();
		}
	});
});
