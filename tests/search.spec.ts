import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { KNOWN, OTHER, isListed, mostDownloaded, nameOf, weekLeader } from './listed';
import { hasEveryWord, stem } from '../src/lib/search/words';

const { plugins } = JSON.parse(readFileSync('static/observatory/plugin-directory.json', 'utf-8'));

async function search(request: APIRequestContext, query: string) {
	const response = await request.post('/api/search', { data: { query } });
	expect(response.status()).toBe(200);
	return response.json();
}

test.describe('Search', () => {
	// Searches that found nothing while search only matched the exact phrase
	for (const [query, id, kind] of [
		['sync with google calendar', 'sync-google-calendar', 'all'],
		['is dataview abandoned', 'dataview', 'all'],
		['plugins by blacksmithgu', 'dataview', 'all'],
		['plugins by Michael Brenan', 'dataview', 'all'],
		['blacksmithgu', 'dataview', 'all'],
		['blacksmihtgu', 'dataview', 'spelling'],
		['data view', 'dataview', 'all'],
		['excaldraw', 'obsidian-excalidraw-plugin', 'spelling'],
		['tempalter', 'templater-obsidian', 'spelling'],
		['taks', 'obsidian-tasks-plugin', 'spelling'],
		['heatmap calender', 'heatmap-calendar', 'spelling']
	]) {
		test(`"${query}" finds ${id} first`, async ({ request }) => {
			test.skip(!isListed(id), 'It left the list');
			const results = await search(request, query);
			expect(results.kind).toBe(kind);
			expect(results.plugins[0].id).toBe(id);
		});
	}

	// None of these plugins uses the words itself
	for (const [query, id] of [
		['publish my notes as a website', 'digitalgarden'],
		['back up my vault', 'obsidian-git'],
		['make slides from notes', 'obsidian-advanced-slides']
	]) {
		test(`"${query}" finds ${id}, which does that job`, async ({ request }) => {
			test.skip(!isListed(id), 'It left the list');
			const { plugins } = await search(request, query);
			expect(plugins.slice(0, 3).map((plugin: { id: string }) => plugin.id)).toContain(id);
		});
	}

	test('the exact words of a job bring its best plugin first', async ({ request }) => {
		test.skip(!isListed('obsidian-git'), 'It left the list');
		const { plugins } = await search(request, 'back up my vault');
		expect(plugins[0].id).toBe('obsidian-git');
	});

	test('a plugin’s name still finds it first', async ({ request }) => {
		test.skip(!isListed('obsidian-style-settings'), 'It left the list');
		const results = await search(request, 'style settings');
		expect(results.plugins[0].id).toBe('obsidian-style-settings');
		expect(results.sure).toBe(true);
	});

	for (const query of ['folder notes plugin', 'obsidian folder notes', 'notes folder']) {
		test(`"${query}" still finds the plugin with that name first`, async ({ request }) => {
			test.skip(!isListed('folder-notes'), 'It left the list');
			const { plugins } = await search(request, query);
			expect(plugins[0].id).toBe('folder-notes');
		});
	}

	test('says when only some of the words match', async ({ request }) => {
		const results = await search(request, 'handwriting to LaTeX on a Kindle');
		expect(results.kind).toBe('some');
		expect(results.plugins.length).toBeGreaterThan(0);
	});

	test('the most downloaded plugins come first when searched by name', async ({ request }) => {
		const top = [...plugins].sort((a, b) => b.downloads - a.downloads).slice(0, 25);
		for (const plugin of top) {
			const results = await search(request, plugin.name);
			const names = results.plugins.map((p: { name: string }) => p.name);
			expect(names[0].toLowerCase(), plugin.name).toBe(plugin.name.toLowerCase());
		}
	});

	test('still finds everything the exact phrase appears in', async ({ request }) => {
		for (const query of ['kanban', 'daily notes', 'mind map', 'templater', 'word count']) {
			const before = plugins.filter((p: any) =>
				`${p.name} ${p.description} ${p.author}`.toLowerCase().includes(query)
			);
			expect((await search(request, query)).total).toBeGreaterThanOrEqual(before.length);
		}
	});

	test('matches word endings without matching other words', () => {
		for (const [a, b] of [
			['notes', 'note'],
			['files', 'file'],
			['coding', 'code'],
			['tables', 'table'],
			['boxes', 'box'],
			['collaborate', 'collaboration']
		]) {
			expect(stem(a), `${a} and ${b}`).toBe(stem(b));
		}
		for (const word of ['notes', 'note', 'noted']) expect(stem(word)).not.toBe(stem('not'));
		expect(hasEveryWord('has not been reviewed', ['notes'])).toBe(false);
		expect(hasEveryWord('filter by profile', ['files'])).toBe(false);
		expect(hasEveryWord('open a file', ['files'])).toBe(true);
	});

	test("finds nothing by Obsidian's review notice, which descriptions leave out", async ({
		request
	}) => {
		const { total } = await search(request, 'manually reviewed by staff');
		expect(total).toBeLessThan(100);
	});

	test('handles nonsense, empty and malformed searches', async ({ request }) => {
		expect((await search(request, 'xqzzv blorp')).kind).toBe('none');
		expect((await search(request, ' ?! ')).kind).toBe('none');
		await search(request, 'word '.repeat(5000));
		expect((await request.post('/api/search', { data: { query: 5 } })).status()).toBe(400);
		expect((await request.post('/api/search', { data: 'not json' })).status()).toBe(400);
	});

	test('does not pretend to have found something', async ({ request }) => {
		for (const query of ['how do I', 'who are you', 'tell me a joke']) {
			expect((await search(request, query)).kind, query).toBe('none');
		}
		for (const query of ['go to hell', 'what the hell']) {
			const weak = await search(request, query);
			expect(weak, query).toMatchObject({ kind: 'weak', sure: false });
			expect(weak.plugins.length).toBeLessThanOrEqual(3);
		}
		// Half typed, misspelt and exact names still open with Enter
		for (const query of ['excal', 'excaldraw', 'dark mo', 'to do', 'git hub', 'dataview']) {
			expect((await search(request, query)).sure, query).toBe(true);
		}
	});

	/** Opens the box in the header */
	async function openBox(page: Page) {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.getByRole('button', { name: 'Search or ask' }).click();
		const dialog = page.getByRole('dialog');
		return { dialog, input: dialog.getByRole('combobox', { name: 'Search or ask' }) };
	}

	const noAnswer = `${JSON.stringify({ answer: { text: '', textLinks: [], links: [] } })}\n`;

	test('Enter asks the Observatory agent instead of opening a poor match', async ({ page }) => {
		const asked: string[] = [];
		await page.route('**/api/answers', (route) => {
			asked.push(route.request().postDataJSON().question);
			return route.fulfill({ body: noAnswer });
		});
		const { dialog, input } = await openBox(page);
		const queries = ['what the hell', 'xqzzv blorp', 'handwriting to LaTeX on a Kindle'];
		for (const [i, query] of queries.entries()) {
			await input.fill(query);
			await expect(dialog.getByRole('option', { selected: true })).toContainText(
				'Ask the Observatory agent'
			);
			await input.press('Enter');
			await expect.poll(() => asked).toEqual(queries.slice(0, i + 1));
			await expect(dialog.getByText("I don't have anything that really fits that")).toBeVisible();
			await expect(dialog.getByRole('option', { selected: true })).toHaveCount(0);
			await expect(page).toHaveURL('/');
		}

		// The closest plugins are still there, and the arrow keys can choose one
		await input.fill('what the hell');
		await expect(dialog.getByText('Nothing really matches that')).toBeVisible();
		await input.press('ArrowDown');
		await input.press('Enter');
		await expect(page).toHaveURL(/\/plugins\/./);
	});

	test('the box says it has an agent where that fits, and never half of it', async ({ page }) => {
		for (const [width, fits] of [
			[1280, true],
			[320, false]
		] as const) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/', { waitUntil: 'networkidle' });
			const form = page.getByRole('main').locator('form', { has: page.getByRole('combobox') });
			const field = (await form.getByRole('combobox').boundingBox())!;
			const words = (await form.getByText('our agent', { exact: true }).boundingBox())!;
			if (fits) expect(words.x + words.width).toBeLessThanOrEqual(field.x + field.width);
			expect(words.y < field.y + field.height, `at ${width} pixels`).toBe(fits);
			await form.getByRole('combobox').fill('dataview');
			await expect(form.getByText('our agent', { exact: true })).toBeHidden();
		}
	});

	test('the box is the same on every page that has one', async ({ page }) => {
		await page.route('**/api/answers', (route) => route.fulfill({ body: noAnswer }));
		for (const path of [
			'/',
			'/categories/task-management',
			'/guides/dataview-datacore-or-bases'
		]) {
			await page.goto(path, { waitUntil: 'networkidle' });
			const main = page.getByRole('main');
			const input = main.getByRole('combobox', { name: 'Search or ask' });
			await input.fill('xqzzv blorp');
			await expect(main.getByRole('option')).toHaveCount(1);
			await input.press('Enter');
			await expect(main.getByText("I don't have anything that really fits that")).toBeVisible();
			await expect(main.getByRole('link', { name: 'browse the categories' })).toBeVisible();
			await input.fill(KNOWN.name);
			await expect(main.getByRole('option').first()).toContainText(KNOWN.name);
			await input.press('Enter');
			await expect(page).toHaveURL(`/plugins/${KNOWN.id}`);
		}
		await page.goto('/plugins?search=xqzzv+blorp', { waitUntil: 'networkidle' });
		await expect(page.getByText('No results.')).toBeVisible();
		await page.getByRole('main').getByRole('button', { name: 'Ask the Observatory agent' }).click();
		await expect(page.getByText("I don't have anything that really fits that")).toBeVisible();
	});

	test('the header search shows results without putting the words in an address', async ({
		page
	}) => {
		const addresses: string[] = [];
		page.on('request', (r) => addresses.push(r.url()));
		const { dialog, input } = await openBox(page);
		await input.pressSequentially('excaldraw', { delay: 20 });
		await expect(dialog.getByText('match a similar spelling')).toBeVisible();
		await expect(dialog.getByRole('option').first()).toContainText('Excalidraw');
		expect(addresses.filter((url) => url.includes('excal'))).toEqual([]);
		expect(addresses.filter((url) => url.includes('plugin-directory.json'))).toEqual([]);

		await input.fill('');
		await expect(dialog.getByRole('option')).toHaveCount(0);
	});

	test('Enter waits for the results of what was typed', async ({ page }) => {
		const { dialog, input } = await openBox(page);
		await input.fill(OTHER.name);
		await expect(dialog.getByRole('option').first()).toContainText(OTHER.name);

		let answer = () => {};
		const held = new Promise<void>((resolve) => (answer = resolve));
		await page.route('**/api/search', async (route) => {
			await held;
			await route.continue();
		});
		await input.fill(KNOWN.name);
		await input.press('Enter');
		await page.waitForTimeout(300);
		await expect(page).toHaveURL('/');

		answer();
		await expect(page).toHaveURL(`/plugins/${KNOWN.id}`);
	});

	test('text in the homepage results can be selected', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.route('**/api/answers', (route) => route.fulfill({ body: noAnswer }));
		await page.locator('#home-search').fill('xqzzv');
		await expect(page.locator('#home-search-results').getByRole('option')).toHaveCount(1);
		await page.locator('#home-search').press('Enter');
		const note = page.getByText("I don't have anything that really fits that");
		await expect(note).toBeVisible();
		const box = (await note.boundingBox())!;
		await page.mouse.move(box.x + 5, box.y + 12);
		await page.mouse.down();
		await page.mouse.move(box.x + 160, box.y + box.height / 2, { steps: 5 });
		await page.mouse.up();
		await expect(note).toBeVisible();
		expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(5);
	});

	test('the header search says when it fails', async ({ page }) => {
		await page.route('**/api/search', (route) => route.abort());
		const { dialog, input } = await openBox(page);
		await input.fill('kanban');
		await expect(dialog.getByText("Search isn't working right now")).toBeVisible();
	});

	test('the plugins page lists the best match first until a column is chosen', async ({ page }) => {
		await page.goto(`/plugins?search=is+${encodeURIComponent(KNOWN.name)}+abandoned`);
		await expect(page.locator('tbody tr').first()).toContainText(KNOWN.name);
		await page.goto('/plugins?search=excaldraw');
		await expect(page.getByText('match a similar spelling')).toBeVisible();
		await page.goto('/plugins?search=kanban&sort=name&direction=desc');
		await expect(page.locator('tbody tr').first()).not.toContainText('Obsidian Kanban');
		await page.goto('/plugins');
		await expect(page.locator('tbody tr').first()).toContainText(weekLeader);
		await page.goto('/plugins?sort=downloads');
		await expect(page.locator('tbody tr').first()).toContainText(nameOf(mostDownloaded()));
	});
});
