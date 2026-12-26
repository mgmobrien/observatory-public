import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { linesByPlugin } from '../src/lib/visitor-lines';
import { ASK_AGENT, isOld, linesOf, loadoutPath, prepareLoadouts, readLoadouts, turnedOnBy } from '../src/lib/visitor-loadouts';

const loadout = (more: object = {}) => ({
	who: 'Someone',
	id: 7,
	date: '2026-12-26',
	issue: 5,
	purpose: 'Meeting notes.',
	plugins: [
		{ id: 'dataview', since: '2024-03', why: 'Lists my meetings.' },
		{ id: 'calendar' },
		{ id: 'copied', why: 'It is nice to have.' },
		{ id: 'my-own' }
	],
	stopped: [{ id: 'kanban', until: '2026-05', why: 'It lost cards.' }],
	...more
});
const known = (id: string) =>
	['dataview', 'calendar', 'kanban', 'copied'].includes(id)
		? { name: id.toUpperCase(), listed: true, category: { id: 'a', name: 'A' }, owner: id === 'kanban' ? 'someone' : 'other' }
		: undefined;

test('shows only what is fit to show', () => {
	expect(readLoadouts([loadout()])).toEqual([loadout()]);
	for (const file of [null, {}, 'x', [null], [[]], ['x']]) expect(readLoadouts(file)).toEqual([]);
	for (const more of [{ who: '../evil' }, { id: '7' }, { issue: '5/evil' }, { date: 'today' }, { plugins: [] }, { plugins: [{ id: 'a b' }] }])
		expect(readLoadouts([loadout(more)]), JSON.stringify(more)).toEqual([]);
	const [read] = readLoadouts([
		loadout({ extra: 1, ours: 'yes', purpose: 'See https://evil.example', plugins: [{ id: 'dataview', why: '<img src=x>', since: 'soon', extra: 1 }] })
	]);
	expect(read).toEqual({ who: 'Someone', id: 7, date: '2026-12-26', issue: 5, plugins: [{ id: 'dataview' }], stopped: loadout().stopped });
	expect(readLoadouts([loadout(), loadout({ who: 'someone', date: '2026-12-27' })])).toHaveLength(1);
});

test('sorts the plugins, and leaves out blocked ones', () => {
	const [page] = prepareLoadouts(readLoadouts([loadout()]), known, new Set(['copied']));
	expect([page.plugins, page.reasons]).toEqual([3, 1]);
	expect(page.explained.map(({ name }) => name)).toEqual(['DATAVIEW']);
	expect(page.others.map(({ plugins }) => plugins.map(({ id }) => id))).toEqual([['calendar']]);
	expect(page.unlisted).toEqual([{ id: 'my-own' }]);
	expect(page.stopped[0]).toMatchObject({ until: '2026-05', maker: true });
	expect(JSON.stringify(page)).not.toContain('copied');
});

test('reasons become lines, except those of people at System 3', () => {
	const plugins = { dataview: {}, kanban: {} };
	const lines = linesByPlugin(linesOf(readLoadouts([loadout()])), plugins);
	expect(lines.get('dataview')?.[0]).toMatchObject({ who: 'Someone', lane: 'use', since: '2024-03', loadout: true });
	expect(lines.get('kanban')?.[0]).toMatchObject({ lane: 'left', until: '2026-05' });
	expect(linesOf(readLoadouts([loadout({ ours: true })]))).toEqual([]);
	expect([...turnedOnBy(readLoadouts([loadout()])).keys()]).toEqual(['calendar', 'my-own']);
	expect(turnedOnBy(readLoadouts([loadout({ ours: true })])).size).toBe(0);
});

test('knows an old loadout and a maker', () => {
	expect([isOld('2026-12-26', '2027-02-23'), isOld('2026-12-26', '2027-02-24')]).toEqual([false, true]);
	const makerOf = (makers: string[]) => prepareLoadouts(readLoadouts([loadout()]), known, new Set(), new Set(makers))[0].isMaker;
	expect([makerOf(['someone']), makerOf(['other'])]).toEqual([true, undefined]);
});

test('the page asks for loadouts, and the guide it names says how', async ({ page, request }) => {
	await page.goto('/loadouts#add');
	await expect(page.getByText(ASK_AGENT)).toBeVisible();
	const guide = await (await request.get('/loadouts.md')).text();
	for (const heading of ['Which plugins do you use?', 'What do you use Obsidian for?', 'Which plugins did you stop using?', 'Should we remind you to update it?'])
		expect(guide).toContain(`### ${heading}\n`);
});

test('every loadout has a page, and an unknown one leads to the list', async ({ page, request }) => {
	const saved = readLoadouts(
		JSON.parse(fs.readFileSync('src/lib/data/observatory-derived/visitor-loadouts.json', 'utf-8'))
	);
	const answer = await request.get('/loadouts/from/no-such-person', { maxRedirects: 0 });
	expect([answer.status(), answer.headers().location]).toEqual([307, '/loadouts']);
	await page.goto('/loadouts');
	await expect(page.getByTestId('visitor-loadouts')).toHaveCount(saved.length ? 1 : 0);
	for (const { who } of saved.slice(0, 3)) {
		await page.goto(loadoutPath(who));
		await expect(page.locator('h1')).toHaveText(`What ${who} uses in Obsidian`);
	}
});
