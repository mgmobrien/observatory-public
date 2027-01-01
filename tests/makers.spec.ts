import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import {
	buildMakerNames,
	buildMakers as build,
	makerName,
	pagesFor,
	sharedWork,
	unlistedDescription,
	withoutRemoved,
	type MakerProfile,
	type MakersFile,
	type PluginSource,
	type UnlistedRepo
} from '../src/lib/makers';
import { KNOWN, isListed } from './listed';

const DATA_DATE = '2026-12-22';
const empty: MakersFile = { pages: [], people: {}, members: {}, accounts: {} };
const reposOf = (sources: PluginSource[]) => new Map(sources.map(({ id, repo }) => [id, repo!]));
/** Decides who gets a page as the nightly update does */
const buildMakers = (sources: PluginSource[], file: Partial<MakersFile>, dataDate: string) => {
	const whole = { ...empty, ...file };
	return build(sources, { ...whole, pages: pagesFor(reposOf(sources), whole, whole.pages) }, dataDate);
};
const unlisted = (extra: Partial<UnlistedRepo> = {}): UnlistedRepo => ({
	name: 'draft',
	description: null,
	stars: 0,
	pushedAt: '2026-12-01T00:00:00Z',
	createdAt: '2026-11-01T00:00:00Z',
	language: 'TypeScript',
	archived: false,
	manifest: { id: 'draft', name: 'Draft', version: '0.1.0', description: 'Does something' },
	releases: 1,
	latestRelease: '0.1.0',
	latestReleaseAt: '2026-12-01T00:00:00Z',
	readmeLength: 900,
	mentionsBrat: false,
	beta: false,
	...extra
});

/** Counts for the last `days` days, growing by `perDay` */
const points = (days: number, perDay: number) =>
	Array.from({ length: days }, (_, i) => ({
		date: new Date(Date.parse(DATA_DATE) - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
		count: 100 + i * perDay
	}));
const source = (id: string, repo: string, extra: Partial<PluginSource> = {}): PluginSource => ({
	id,
	name: id,
	author: 'Ada',
	description: '',
	repo,
	total: 100,
	points: points(30, 10),
	...extra
});

test.describe('Who makes a plugin', () => {
	test('Two people with the same name are not joined', () => {
		const makers = buildMakers(
			[source('a', 'ada1/a'), source('b', 'Ada1/b'), source('c', 'ada2/c'), source('d', 'ada2/d')],
			empty,
			DATA_DATE
		);
		expect(makers.map(({ login, plugins }) => [login, plugins.length])).toEqual([
			['ada1', 2],
			['ada2', 2]
		]);
		expect(buildMakerNames(makers)).toEqual({});
	});

	test('One plugin is enough only when there is more to show', () => {
		const sources = [source('a', 'ada/a'), source('b', 'bob/b')];
		const account = { login: 'Ada', checkedAt: '2026-12-01T00:00:00Z', status: 'ok' as const };
		const logins = (file: Partial<MakersFile>) =>
			buildMakers(sources, file, DATA_DATE).map(({ login }) => login.toLowerCase());
		expect(logins({})).toEqual([]);
		expect(logins({ pages: ['ada'] })).toEqual(['ada']);
		expect(logins({ accounts: { ada: { ...account, unlisted: [unlisted()] } } })).toEqual(['ada']);
		// Nobody could install these
		for (const extra of [{ releases: 0 }, { readmeLength: 50 }, { archived: true }]) {
			expect(logins({ accounts: { ada: { ...account, unlisted: [unlisted(extra)] } } })).toEqual([]);
		}
		expect(logins({ people: { a: { bob: 12 } } })).toEqual(['ada', 'bob']);
	});

	test('Only makers of several plugins are ranked', () => {
		const makers = buildMakers(
			[source('a', 'ada/a'), source('b', 'bob/b'), source('c', 'bob/c')],
			{ pages: ['ada'] },
			DATA_DATE
		);
		expect(makers.map(({ login, rank }) => [login, rank?.of]).sort()).toEqual([
			['ada', undefined],
			['bob', 1]
		]);
	});

	test('Work on the same plugin joins two makers from both sides', () => {
		const makers = buildMakers(
			[source('a', 'ada/a'), source('b', 'bob/b')],
			{ people: { a: { bob: 12 } } },
			DATA_DATE
		);
		const [ada, bob] = ['ada', 'bob'].map((login) => makers.find((maker) => maker.login === login)!);
		expect(ada.people.map(({ login }) => login)).toEqual(['bob']);
		expect([ada.helpers, ada.helped]).toEqual([1, 0]);
		expect(bob.people.map(({ login }) => login)).toEqual(['ada']);
		expect([bob.helpers, bob.helped]).toEqual([0, 1]);
		expect(bob.shared[0].owner).toBe('ada');
	});

	test('Someone who asked to be removed is on no page', () => {
		const sources = [source('a', 'Ada/a'), source('b', 'ada/b'), source('c', 'bob/c'), source('d', 'cy/d')];
		const { repos, commits, ...rest } = withoutRemoved(['ada'], {
			repos: reposOf(sources),
			accounts: { ada: { login: 'Ada', checkedAt: '2026-12-01T00:00:00Z', status: 'ok' } },
			commits: { a: { bob: 9 }, c: { Ada: 9, cy: 5 } },
			members: { ada: ['bob'], cy: ['Ada', 'bob'] },
			pages: ['ada', 'bob']
		});
		const people = sharedWork(commits, repos);
		const pages = pagesFor(repos, { ...rest, people }, rest.pages);
		expect(JSON.stringify([pages, people, rest]).toLowerCase()).not.toContain('ada');
		const makers = build(sources, { ...rest, people, pages }, DATA_DATE);
		expect(makers.map(({ login }) => login).sort()).toEqual(['bob', 'cy']);
		expect(makers.flatMap(({ people, groups }) => [...people, ...groups]).map(({ login }) => login)).not.toContain('ada');
	});

	test('Commits that came with a copied history join nobody', () => {
		const repos = new Map(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => [id, `${id}/${id}`]));
		const copied = Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f'].map((id) => [id, { liam: 14 }]));
		expect(sharedWork({ ...copied, g: { liam: 60, bob: 2, G: 90 } }, repos)).toEqual({ g: { liam: 60 } });
	});

	test('A plugin that left the list keeps the page alive but adds no downloads', () => {
		const [maker] = buildMakers(
			[source('a', 'ada/a'), source('b', 'ada/b', { lastListed: '2026-01-01' })],
			empty,
			DATA_DATE
		);
		expect(maker.week).toBe(70);
		expect(maker.change).toBe(0);
		expect(maker.departed.map(({ id }) => id)).toEqual(['b']);
	});

	test('A plugin that moved belongs to its new account', () => {
		const [maker] = buildMakers(
			[
				source('a', 'group/a', { author: 'Group', earlierAuthor: 'Ada' }),
				source('b', 'group/b', { author: 'Group' })
			],
			empty,
			DATA_DATE
		);
		expect(maker.name).toBe('Group');
		expect(maker.plugins.map(({ earlierAuthor }) => earlierAuthor)).toEqual(['Ada', undefined]);
	});

	test('The change is left out when new plugins hold much of the week', () => {
		const [maker] = buildMakers(
			[source('a', 'ada/a'), source('b', 'ada/b', { points: points(6, 50) })],
			empty,
			DATA_DATE
		);
		expect(maker.week).toBe(70 + 250);
		expect(maker.change).toBeNull();
	});

	test('An email address is never used as a name', () => {
		expect(makerName('ada', ['ada@example.com', 'ada@example.com'])).toBe('ada');
	});

	test('The page uses the name that most plugins give', () => {
		expect(makerName('kepano', ['@kepano', 'kepano', 'Steph'])).toBe('kepano');
		expect(makerName('no-instructions', ['System 3', 'Relay.md'])).toBe('no-instructions');
	});
});

test.describe('Maker pages', () => {
	test('A plugin leads to its maker, whose page lists every plugin', async ({ page }) => {
		await page.goto(`/plugins/${KNOWN.id}`);
		await page.getByRole('link', { name: KNOWN.author }).first().click();
		await expect(page).toHaveURL(`/makers/${KNOWN.maker}`);
		await expect(page.getByTestId('maker-headline')).toContainText('downloads this week');
		await expect(page.getByRole('link', { name: KNOWN.name, exact: true }).first()).toBeVisible();
		const makerOf = JSON.parse(readFileSync('static/observatory/page-data/maker-of.json', 'utf8'));
		const theirs = Object.keys(makerOf).filter((id) => makerOf[id] === KNOWN.maker && isListed(id));
		for (const id of theirs) await expect(page.locator(`main a[href="/plugins/${id}"]`).first()).toBeVisible();
	});

	test('Pointing at the chart, or the arrow keys, read one week in every row', async ({ page }) => {
		await page.goto(`/makers/${KNOWN.maker}`);
		const week = page.getByTestId('timeline-week');
		const value = page.getByTestId('timeline-value').first();
		const newest = await value.textContent();
		await expect(async () => {
			await page.locator('[data-plot]').first().hover({ position: { x: 200, y: 40 } });
			await expect(week).toContainText('week to', { timeout: 500 });
		}).toPass();
		expect(await value.textContent()).not.toBe(newest);
		await page.mouse.move(0, 0);
		await expect(week).toHaveText('Downloads this week');
		const chart = page.getByRole('group', { name: /Weekly downloads/ });
		await chart.focus();
		await chart.press('ArrowLeft');
		await expect(value).toHaveText(newest!.trim());
		await expect(week).toContainText('week to');
	});

	test('Other spellings and names redirect, and unknown ones are a 404', async ({ request }) => {
		const name = KNOWN.author.toLowerCase().replace(/[^a-z0-9]+/g, '-');
		for (const [from, status, to] of [
			[`/makers/${KNOWN.maker.toUpperCase()}`, 308, `/makers/${KNOWN.maker}`],
			[`/makers/${name}`, 307, `/makers/${KNOWN.maker}`],
			[`/makers/${name}.md`, 307, `/makers/${KNOWN.maker}.md`]
		] as const) {
			const response = await request.get(from, { maxRedirects: 0 });
			expect(response.status()).toBe(status);
			expect(response.headers().location).toBe(to);
		}
		expect((await request.get('/makers/nobody-by-this-name')).status()).toBe(404);
	});

	test('An account whose plugins moved to another one leads there', async ({ request }) => {
		const { moved = {} }: MakersFile = JSON.parse(readFileSync('static/observatory/makers.json', 'utf8'));
		test.skip(!Object.keys(moved).length, 'No maker has moved yet');
		for (const login of Object.keys(moved).slice(0, 20)) {
			const response = await request.get(`/makers/${login}`);
			expect(response.status(), login).toBe(200);
			expect(new URL(response.url()).pathname, login).not.toBe(`/makers/${login}`);
			expect((await request.get(`/makers/${login}.md`)).status(), login).toBe(200);
		}
	});

	test('Agents get the same facts as Markdown', async ({ request }) => {
		const text = await (await request.get(`/makers/${KNOWN.maker}.md`)).text();
		expect(text).toContain(`# ${KNOWN.author}`);
		expect(text).toContain(`| ${KNOWN.name} | \`${KNOWN.id}\` |`);
	});

	test('Makers can be found by name', async ({ page }) => {
		await page.goto(`/makers?q=${encodeURIComponent(KNOWN.author)}`);
		await expect(page.getByRole('link', { name: KNOWN.author, exact: true })).toHaveAttribute(
			'href',
			`/makers/${KNOWN.maker}`
		);
	});

	test('The map leads from a plugin to the people who worked on it', async ({ page }) => {
		await page.goto('/makers/blacksmithgu');
		const map = page.getByTestId('maker-people');
		test.skip(!(await map.count()), 'The nightly update has not asked GitHub about these plugins yet');
		await map.scrollIntoViewIfNeeded();
		await map.getByRole('link', { name: 'PJ Eby' }).click();
		await expect(page).toHaveURL(/\/makers\/pjeby#people$/);
	});

	test('Makers can take ownership of their page by email', async ({ page }) => {
		await page.goto('/makers/pjeby');
		await page.getByRole('link', { name: 'Take ownership of this page' }).click();
		await expect(page.getByLabel('Your GitHub account')).toHaveValue('pjeby');
		await expect(page.getByTestId('ownership-line')).toHaveText('I own observatory.md/makers/pjeby');
		await page.getByLabel('What would you like to change?').fill('Fix the name & place');
		const email = await page.getByRole('link', { name: 'Write the email' }).getAttribute('href');
		const { pathname, searchParams } = new URL(email!);
		expect(pathname).toBe('contact@system3.md');
		expect(searchParams.get('subject')).toBe('My page on Observatory: pjeby');
		expect(searchParams.get('body')).toContain('https://observatory.md/makers/pjeby');
		expect(searchParams.get('body')).toContain('Fix the name & place');
	});

	test('A written profile links its sources', async ({ page, request }) => {
		await page.goto('/makers/blacksmithgu');
		await expect(page.getByTestId('maker-summary')).toContainText('Dataview');
		const sources = page.getByTestId('maker-sources');
		await expect(sources.getByRole('link', { name: 'their GitHub profile' })).toHaveAttribute(
			'href',
			'https://github.com/blacksmithgu'
		);
		expect(await (await request.get('/makers/blacksmithgu.md')).text()).toContain('## About');
	});
});

test("A maker's plugins stand on one chart, with the category's leaders a click away", async ({ page }) => {
	await page.goto('/makers/chrisgrieser');
	const chart = page.locator('#compare');
	await expect(chart.getByRole('heading')).toHaveText(/^How .+'s plugins compare$/);
	const key = chart.getByTestId('compare-key');
	const linked = () =>
		key.getByRole('link', { name: /^Open / }).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
	await expect(key.getByRole('link', { name: /^Open / }).nth(1)).toBeVisible();
	const own = await linked();
	for (const href of own) expect(href).toMatch(/^\/plugins\/[\w-]+$/);

	await expect(async () => {
		await chart.getByText(/^Top in /).click();
		await expect.poll(linked, { timeout: 1000 }).not.toEqual(own);
	}).toPass();
	await chart.getByText('All time', { exact: true }).click();
	await expect(chart.getByTestId('compare-period')).toHaveText(/20(1|2)\d to /);
});

test.describe('Written profiles', () => {
	const profiles: Record<string, MakerProfile> = JSON.parse(
		readFileSync('static/observatory/maker-profiles.json', 'utf8')
	);
	test('Nobody who asked to be removed is still in the files', () => {
		const removed: string[] = JSON.parse(readFileSync('src/lib/data/removed-makers.json', 'utf8'));
		const { pages }: MakersFile = JSON.parse(readFileSync('static/observatory/makers.json', 'utf8'));
		for (const login of removed) {
			expect(login).toBe(login.toLowerCase());
			expect(pages).not.toContain(login);
			expect(Object.keys(profiles)).not.toContain(login);
		}
	});

	const words = (text: string) => text.split(/\s+/).length;

	for (const [login, profile] of Object.entries(profiles)) {
		test(`${login} follows the rules in docs/maker-profiles.md`, () => {
			expect(login).toBe(login.toLowerCase());
			// What it says about the person has to come from a page of theirs
			if (profile.about || profile.place) expect(profile.sources.length).toBeGreaterThan(0);
			for (const url of [...profile.sources, ...profile.projects.map(({ url }) => url)]) {
				expect(url).toMatch(/^https:\/\//);
			}
			expect(words(profile.summary)).toBeLessThanOrEqual(75);
			for (const { text } of profile.projects) expect(words(text)).toBeLessThanOrEqual(45);
			const text = [profile.summary, profile.about, profile.now, ...profile.projects.map(({ text }) => text)].join(' ');
			expect(text).not.toMatch(/—|\S@\S+\.\S|\b(he|she|his|her|him|hers)\b/i);
			expect(text).not.toMatch(/\b(aged?|married|wife|husband|son|daughter|student|studying|religion|illness)\b/i);
		});
	}
});

test("Text left over from Obsidian's sample plugin is not a description", () => {
	const manifest = {
		id: 'mind-map',
		name: 'Mind Map',
		version: '1.0.0',
		description: 'Demonstrates some of the capabilities of the Obsidian API.'
	};
	expect(unlistedDescription(unlisted({ manifest, description: 'Draws mind maps' }))).toBe('Draws mind maps');
	expect(unlistedDescription(unlisted({ manifest, description: null }))).toBe('');
	expect(unlistedDescription(unlisted({ manifest: { ...manifest, description: 'Its own words' } }))).toBe('Its own words');
});
