import { expect, test } from '@playwright/test';
import { draw, growthStart, viewsFor } from '../src/lib/compare';
import {
	categoryLeaders,
	excerpt,
	foundTogether,
	namedPlugins,
	prepareNextPlugins,
	relatedPairs,
	sameMaker,
	shorten,
	weeklyPlaces,
	type Candidate
} from '../src/lib/next-plugins';
import { findSimilar, words } from '../src/lib/similar';
import { KNOWN, leaderOf, nameOf } from './listed';

const plugin = (id: string, over: Partial<Candidate> = {}): Candidate => ({
	id,
	name: id,
	description: '',
	week: 10,
	change: 0,
	weeks: [10, 10],
	since: '2025-01-01',
	version: '2026-01-01',
	category: 'a',
	tags: [],
	...over
});
const noPairs = { collected: '', vaults: 0, alone: {}, together: {} };

test('words drop filler and plural endings, and read Chinese in pairs', () => {
	expect(words('Create the Kanban boards for your vault')).toEqual(['create', 'kanban', 'board']);
	expect(words('MindMap')).toEqual(['mind', 'map']);
	expect(words('番茄钟')).toEqual(['番茄', '茄钟']);
});

test('similar plugins share uncommon words, and never include the plugin itself', () => {
	const filler = Array.from({ length: 40 }, (_, i) => ({
		id: `f${i}`,
		name: `Filler${i}`,
		description: `thing${i} export`,
		week: 5
	}));
	const boards = ['Kanban', 'Card Board', 'Kanban Lite'].map((name) => ({
		id: name,
		name,
		description: 'Kanban boards with cards',
		week: 5
	}));
	const all = [...filler, ...boards];
	const similar = findSimilar(all, all, 5).get('Kanban')!;
	expect([...similar].sort()).toEqual(['Card Board', 'Kanban Lite']);
	expect(findSimilar(all, all, 5, (_, id) => id === 'Card Board').get('Kanban')).toEqual([
		'Kanban Lite'
	]);
});

test('similar plugins are matched on what our profiles say they do', () => {
	const profile = (description: string, uses: string[], related: Array<[string, string]> = []) =>
		({
			description,
			uses,
			searches: uses,
			related: related.map(([name, relation]) => ({ name, relation, quote: '' }))
		}) as Candidate['profile'];
	const listed = [
		...Array.from({ length: 40 }, (_, i) => plugin(`f${i}`, { description: `thing${i} export` })),
		// Its maker's words match nothing
		plugin('Alpha', { description: 'Magic!', profile: profile('Draws gantt timelines', ['plan a gantt timeline']) }),
		plugin('Beta', { profile: profile('Gantt timeline from notes', ['plan a gantt timeline'], [['Alpha', 'alternative']]) }),
		plugin('Gamma', { profile: profile('Gantt timeline exporter', ['export a gantt timeline'], [['Alpha', 'partner']]) }),
		plugin('Delta', { description: 'Gantt timeline for tasks' })
	];
	const next = prepareNextPlugins(listed, listed, noPairs, '2026-12-22');
	expect(next.get('Alpha')!.similar.map(({ id }) => id)).toEqual(['Beta', 'Delta']);

	const { alternatives, together } = relatedPairs(listed);
	expect(alternatives('Alpha', 'Beta')).toBe(true);
	expect(together('Alpha', 'Gamma')).toBe(true);
	expect(together('Alpha', 'Beta')).toBe(false);
});

test('an alternative that a description names is similar, and does not go with the plugin', () => {
	const words = 'Shows tables and lists of notes from a query';
	const listed = [
		plugin('dataview', { name: 'Dataview', description: words }),
		plugin('rethink', {
			name: 'Rethink',
			description: `${words}, and works with Dataview`,
			profile: {
				description: `${words}, and works with Dataview`,
				uses: [],
				searches: [],
				related: [{ name: 'Dataview', relation: 'alternative', quote: '' }]
			}
		}),
		plugin('add-on', { name: 'Add-on', description: `${words}, and works with Dataview` }),
		...['Weather', 'Music', 'Clock', 'Colors'].map((name) => plugin(name, { description: `${name} in a pane` }))
	];
	const next = prepareNextPlugins(listed, listed, noPairs, '2026-12-22').get('dataview')!;
	expect(next.similar.map(({ id }) => id)).toEqual(['rethink']);
	expect(next.namedBy.map(({ id }) => id)).toEqual(['add-on']);
});

test('a plugin named in a description counts only when it goes with the plugin', () => {
	const byName = new Map([
		['Dataview', 'dataview'],
		['Calendar', 'calendar'],
		['Canvas', 'some-canvas']
	]);
	const named = (text: string) => namedPlugins(text, byName);
	expect(named('Adds autocompletion to Dataview queries')).toEqual(['dataview']);
	expect(named('Works With Dataview.')).toEqual(['dataview']);
	expect(named('Requires the Dataview plugin')).toEqual(['dataview']);
	expect(named('Query your notes without Dataview')).toEqual([]);
	expect(named('An alternative to Dataview')).toEqual([]);
	// An ordinary word, unless "plugin" follows
	expect(named('Shows a Calendar of notes')).toEqual([]);
	expect(named('Extends the Calendar plugin')).toEqual(['calendar']);
	// Canvas comes with Obsidian
	expect(named('Extends the Canvas plugin')).toEqual([]);
});

test('plugins found together must beat how common they are anywhere', () => {
	const pairs = {
		collected: '',
		vaults: 1000,
		alone: { a: 200, b: 100, c: 500, d: 100, e: 100, f: 100 },
		together: { 'a|b': 60, 'a|c': 105, 'd|a': 50, 'a|e': 40, 'a|f': 20 }
	};
	const found = foundTogether('a', pairs, (id) => id.toUpperCase())!;
	// c is everywhere, and f has too few shared vaults
	expect(found.plugins.map(({ id }) => id)).toEqual(['b', 'd', 'e']);
	expect(found.plugins[0]).toMatchObject({ share: 0.3, usual: 0.1, both: 60 });
	expect(foundTogether('z', pairs, String)).toBeUndefined();
});

test('rising plugins need a known change, enough downloads and more than a month of counts', () => {
	const listed = [
		plugin('subject'),
		plugin('up', { week: 300, change: 2 }),
		plugin('unknown', { week: 300, change: null }),
		plugin('small', { week: 30, change: 2 }),
		plugin('new', { week: 400, change: 3, since: '2026-12-10' })
	];
	const next = prepareNextPlugins(listed, listed, noPairs, '2026-12-22');
	const { rising, arrivals } = next.get('subject')!;
	expect(rising.map(({ id }) => id)).toEqual(['up']);
	expect(arrivals.map(({ id }) => id)).toEqual(['new']);
	expect(next.get('up')!.rising).toEqual([]);
});

test('a maker gets a treemap only with enough plugins', () => {
	const few = ['a', 'b'].map((id) => plugin(id));
	expect(sameMaker('a', few.slice(0, 1))).toBeNull();
	expect(sameMaker('a', few)).toMatchObject({ plugins: [{ id: 'b' }] });
	const many = ['a', 'b', 'c', 'd', 'e'].map((id) => plugin(id));
	expect(sameMaker('a', many)!.tiles).toHaveLength(5);
});

test('descriptions are cut at a word, around the name that matters', () => {
	expect(shorten('One two three four five six seven', 20)).toBe('One two three four…');
	const long = `${'Filler words that go on. '.repeat(6)}It draws Dataview tables.`;
	expect(excerpt(long, 'Dataview')).toBe('It draws Dataview tables.');
});

test('places are counted per week, and equal plugins share one', () => {
	const places = weeklyPlaces([
		plugin('a', { weeks: [5, 10] }),
		plugin('b', { weeks: [null, 10] }),
		plugin('young', { weeks: [3] })
	]);
	expect(places.get('a')).toEqual([1, 1]);
	expect(places.get('b')).toEqual([null, 1]);
	expect(places.get('young')).toEqual([3]);
});

test('a category counts its further members among the leaders and in its total', () => {
	const listed = [
		plugin('main', { category: 'x', week: 10, weeks: [10] }),
		plugin('also', { category: 'y', alsoIn: ['x'], week: 30, weeks: [30] })
	];
	const { x, y } = categoryLeaders(listed, weeklyPlaces(listed));
	expect(x.plugins.map(({ id }) => id)).toEqual(['also', 'main']);
	expect(x.totals.at(-1)).toBe(40);
	expect(y.totals.at(-1)).toBe(30);
});

const compared = (id: string, weeks: Array<number | null>, categories = ['x']) => ({
	id,
	values: weeks,
	places: weeks.map(() => 1),
	categories
});

test('growth starts where every plugin has a fair first week', () => {
	expect(growthStart(new Array(26).fill(100))).toBe(0);
	// The first two weeks of a young plugin are its launch
	expect(growthStart([...new Array(10).fill(null), ...new Array(16).fill(100)])).toBe(12);
	expect(growthStart(new Array(26).fill(5))).toBeNull();
	expect(growthStart([...new Array(22).fill(null), 50, 60, 70, 80])).toBeNull();

	const old = compared('old', [...new Array(12).fill(100), ...new Array(14).fill(300)]);
	const young = compared('young', [40, 40, ...new Array(13).fill(50), 100]);
	const small = compared('small', new Array(26).fill(2));
	const { from, startedBy, values, missing } = draw('growth', [old, young, small], 26);
	expect(from).toBe(12);
	expect(startedBy).toEqual(['young']);
	expect(draw('growth', [old], 26).startedBy).toEqual([]);
	expect(values.get('old')![0]).toBe(1);
	expect(values.get('young')!.at(-1)).toBe(2);
	expect(missing).toEqual(['small']);
});

test('shares leave out plugins of other categories', () => {
	const category = { id: 'x', name: 'X', totals: new Array(26).fill(200) };
	const own = compared('own', new Array(26).fill(50));
	const other = compared('other', new Array(26).fill(50), ['y']);
	const { values, missing } = draw('share', [own, other], 26, category);
	expect(values.get('own')!.at(-1)).toBe(0.25);
	expect(missing).toEqual(['other']);
	expect(viewsFor(compared('tiny', new Array(26).fill(1)), 26, category)).not.toContain('share');
});

test('people can switch what a plugin is compared with, how, and add any plugin', async ({
	page
}) => {
	await page.goto(`/plugins/${KNOWN.id}#compare`);
	const compare = page.locator('#compare');
	const chart = compare.getByRole('img', { name: / chart\. / });
	const key = compare.getByTestId('compare-key');
	await expect(async () => {
		await compare.getByRole('button', { name: 'Rank' }).click();
		await expect(chart).toHaveAccessibleName(/Rank among all plugins/, { timeout: 500 });
	}).toPass();
	await chart.hover({ position: { x: 300, y: 100 } });
	await expect(compare.getByText(/^Week to /)).toBeVisible();

	const period = compare.getByTestId('compare-period');
	const sixMonths = await period.textContent();
	await compare.getByRole('button', { name: 'All time' }).click();
	await expect(period).not.toHaveText(sixMonths!);
	await expect(period).toContainText(/20\d\d to /);
	await compare.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(chart).toHaveAccessibleName(/by downloads each day/);

	const others = key.getByRole('link');
	const names = () =>
		others.evaluateAll((links) => links.map((link) => link.getAttribute('aria-label')));
	const before = await names();
	await compare.getByRole('button', { name: 'Most similar' }).click();
	await expect.poll(names).not.toEqual(before);

	await compare.getByRole('button', { name: 'Add a plugin' }).click();
	await compare.getByLabel('Find a plugin to compare').fill('Relay');
	await compare.getByTestId('compare-add').getByRole('button', { name: /^Relay / }).first().click();
	await expect(key.getByRole('link', { name: 'Open Relay', exact: true })).toBeVisible();
	await expect(chart).toHaveAccessibleName(/\bRelay\b/);
	const relay = key.getByRole('button', { name: /^Relay / });
	await relay.click();
	await expect(chart).not.toHaveAccessibleName(/\bRelay\b/);
	await key.getByRole('button', { name: 'Relay' }).click();
	await expect(chart).toHaveAccessibleName(/\bRelay\b/);
	await expect(page.getByRole('heading', { name: `Goes with ${KNOWN.name}` })).toBeVisible();
	await expect(page.getByRole('heading', { name: `Where ${KNOWN.name} stands` })).toBeVisible();
});

test('the chart says when a plugin did not load, and shows a plugin added from another category', async ({
	page
}) => {
	await page.goto(`/plugins/${leaderOf('ai-assistance')}/chart/compare?view=share`);
	const compare = page.locator('#compare');
	const chart = compare.getByRole('img', { name: / chart\. / });
	await expect(chart).toHaveAccessibleName(/Share of all downloads/);
	await expect(async () => {
		await compare.getByRole('button', { name: 'Add a plugin' }).click();
		await expect(compare.getByTestId('compare-add')).toBeVisible({ timeout: 500 });
	}).toPass();
	// One of the plugins that the chart compares with by itself
	const other = compare.getByTestId('compare-key').getByRole('link').nth(1);
	const otherId = (await other.getAttribute('href'))!.split('/').at(-1)!;
	const otherName = nameOf(otherId);

	await compare.getByLabel('Find a plugin to compare').fill(KNOWN.name);
	await compare.getByTestId('compare-add').getByRole('button', { name: new RegExp(`^${KNOWN.name} `) }).first().click();
	await expect(chart).toHaveAccessibleName(new RegExp(`Weekly downloads.*${KNOWN.name}`));

	await page.route(`**/plugins/${otherId}/compared.json`, (route) => route.abort());
	await compare.getByRole('button', { name: 'Year', exact: true }).click();
	await expect(compare.getByText(`${otherName} didn't load for this period.`)).toBeVisible();
	await expect(compare.getByText(/more downloads than|most downloads/)).toHaveCount(0);
	await page.unroute(`**/plugins/${otherId}/compared.json`);
	await compare.getByRole('button', { name: 'Try again' }).click();
	await expect(chart).toHaveAccessibleName(new RegExp(otherName.replace(/[^\w ]/g, '.')));
	await expect(compare.getByText("didn't load")).toHaveCount(0);
});

test('a phone shows the plugin\'s own chart first, and four similar cards until asked', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/plugins/dataview');
	const similar = page.locator('#similar');
	const top = async (selector: string) => (await page.locator(selector).boundingBox())!.y;
	expect(await top('#downloads-title')).toBeLessThan(await top('#similar'));
	await expect(page.locator('#compare')).toBeHidden();
	await expect(async () => {
		await page.locator('#charts').getByRole('button', { name: 'Compare' }).click();
		await expect(page.locator('#compare')).toBeVisible({ timeout: 500 });
	}).toPass();
	expect(await top('#compare')).toBeLessThan(await top('#similar'));
	// The key and the chart fit on one screen
	expect((await page.locator('#compare').boundingBox())!.height).toBeLessThan(844);
	const cards = similar.locator('.link-card:visible');
	await expect(cards).toHaveCount(4);
	await expect(async () => {
		await similar.getByRole('button', { name: /^Show \d+ more/ }).click({ timeout: 500 });
		await expect(cards).toHaveCount(8, { timeout: 500 });
	}).toPass();
});
