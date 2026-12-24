import { test, expect } from '@playwright/test';
import { buildSeries, toDate, toDay } from '../src/lib/downloads/series';
import { ordinal, prepareOpening, timeSpan } from '../src/lib/plugin-opening';
import { countTies, movedSince, placesAround } from '../src/lib/places';
import { compareAtSameAge, type SameAge } from '../src/lib/same-age';

const END = toDay('2026-12-22');

/** A plugin that gains `perDay` downloads every day and is `age` days old */
const plugin = (id: string, age: number, perDay: number, first = perDay) => ({
	id,
	points: Array.from({ length: age + 1 }, (_, i) => ({
		date: toDate(END - age + i),
		count: first + perDay * i
	}))
});

test.describe('Downloads at the same age', () => {
	const older = Array.from({ length: 600 }, (_, i) => plugin(`older-${i}`, 700 - i, (i % 100) + 1));

	test('compares a plugin with the 500 before it, at its own age', () => {
		const compared = compareAtSameAge([...older, plugin('new', 50, 81)]).get('new')!;
		// 81 downloads a day beat the 80 of every 100 that get fewer
		expect(compared).toEqual({ plugins: 500, fewer: 400 });
	});

	test('compares early plugins with each other at the age they all reached', () => {
		expect(compareAtSameAge(older).get('older-0')).toEqual({ plugins: 100, fewer: 0 });
	});

	test('leaves out plugins whose age or early downloads are unknown', () => {
		const late = { ...plugin('late', 50, 10), listed: toDate(END - 100) };
		const compared = compareAtSameAge([...older, late, plugin('moved', 50, 10, 90_000), plugin('new', 5, 10)]);
		for (const id of ['late', 'moved', 'new']) expect(compared.has(id), id).toBe(false);
	});
});

test.describe('Places', () => {
	const ranked = [90, 50, 50, 50, 20, 10].map((value, i) => ({
		id: `p${i}`,
		name: `P${i}`,
		value,
		rank: i + 1
	}));
	const around = (index: number) => placesAround(ranked, index).map(({ value }) => value);

	test('the neighbors have other numbers than the plugin', () => {
		expect(around(2)).toEqual([90, 50, 20]);
		expect(around(0)).toEqual([90, 50, 20]);
		expect(around(5)).toEqual([50, 20, 10]);
		expect(placesAround(ranked.slice(0, 1), 0)).toHaveLength(1);
		expect(countTies(ranked).get(50)).toBe(2);
		expect(countTies(ranked).get(90)).toBe(0);
	});

	test('a plugin moves when others pass it, also new ones', () => {
		const moved = movedSince([
			{ id: 'steady', before: 100, now: 100 },
			{ id: 'rising', before: 50, now: 120 },
			{ id: 'new', before: null, now: 110 }
		]);
		expect(Object.fromEntries(moved)).toEqual({ steady: -2, rising: 1 });
	});
});

test.describe('Opening sentence', () => {
	const now = new Date(toDate(END));
	const daysAgo = (days: number) => toDate(END - days);
	const share = (percent: number) =>
		({ plugins: 500, fewer: percent * 5 }) satisfies SameAge;
	const open = (facts: Partial<Parameters<typeof prepareOpening>[0]>, total = 5000) =>
		prepareOpening({
			metadata: {
				name: 'A',
				author: '',
				description: '',
				category: 'c',
				birthdate: daysAgo(400),
				dailyDownloads: 0,
				totalDownloads: total
			},
			departed: false,
			series: null,
			versions: [
				['1.0', daysAgo(400)],
				['1.1', daysAgo(10)]
			],
			now,
			...facts
		});

	test('says how a plugin compares and when it last changed', () => {
		expect(open({ sameAge: share(95) }).headline).toBe(
			'More downloads than nine in ten plugins had at its age, with a new version 10 days ago'
		);
		expect(open({ sameAge: share(50), versions: [['1.0', daysAgo(400)]] }).headline).toBe(
			'About as many downloads as a typical plugin of its age, with no new version since November 2025'
		);
		const categoryWeek = { rank: 1, of: 400, tied: 0, around: [] };
		expect(open({ categoryWeek, categoryName: 'Tasks', sameAge: share(50) }).headline).toMatch(
			/^The most downloaded plugin in Tasks this week, with/
		);
	});

	test('does not judge a new plugin or call an old one broken', () => {
		const metadata = { birthdate: daysAgo(3), totalDownloads: 20 } as never;
		expect(open({ metadata }).headline).toBe('A new plugin that arrived 3 days ago');
		expect(open({ metadata }).note).toBe('It is too new for the numbers to say much yet.');
		expect(open({ versions: [['1.0', daysAgo(800)]] }).note).toContain('doesn’t mean it is broken');
	});

	test('a GitHub release that is not counted yet stops the claim of no new version', () => {
		const maintenance = {
			repo: 'a/b',
			checkedAt: daysAgo(0),
			status: 'ok' as const,
			latestReleaseAt: daysAgo(20)
		};
		expect(open({ versions: [['1.0', daysAgo(800)]], maintenance }).headline).toContain(
			'with a new version on GitHub 20 days ago'
		);
	});

	test('does not date a version that was first seen after a gap in the counts', () => {
		const points = [60, 59, 58, 57, 10, 9, 8].map((days, i) => ({
			date: daysAgo(days),
			count: 100 + i
		}));
		const versions: Array<[string, string]> = [
			['1.0', daysAgo(60)],
			['1.1', daysAgo(10)]
		];
		const { headline } = open({ series: buildSeries(points), versions, sameAge: share(50) });
		expect(headline).toBe('About as many downloads as a typical plugin of its age');
	});

	test('one stray high version does not hide the releases after it', () => {
		// Tasks Calendar Wrapper: 0.8.0 was seen in 2023, before 0.0.8 and everything since
		const opening = open({
			versions: [
				['0.0.7', daysAgo(1360)],
				['0.8.0', daysAgo(1360)],
				['0.3.7', daysAgo(70)],
				['0.4.0', daysAgo(32)]
			],
			sameAge: share(50)
		});
		expect(opening.headline).toBe('About as many downloads as a typical plugin of its age');
		expect(opening.note).not.toContain('broken');
		expect(opening.lastVersion?.isLatest).toBe(false);
	});

	test('says when a day of the week was not counted', () => {
		const points = Array.from({ length: 30 }, (_, i) => ({
			date: daysAgo(29 - i),
			count: 5000 + 100 * (i === 29 ? 28 : i)
		}));
		expect(open({ series: buildSeries(points) }).week!.change).toBe(
			', with 1 day not counted. On the days counted in both weeks: about the same'
		);
	});

	test('a departed plugin gets no sentence, rank or weekly number', () => {
		const opening = open({ departed: true, totalRank: { rank: 1, of: 10, moved: 2, tied: 0, around: [] } }, 0);
		expect(opening).toMatchObject({ headline: null, week: null, category: null });
		expect(opening.total).toMatchObject({ value: null, rank: null });
	});

	test('says how far a plugin moved', () => {
		const moved = (moved: number | null) =>
			open({ totalRank: { rank: 5, of: 10, moved, tied: 0, around: [] } }).total.moved;
		expect(moved(1)).toBe('Up 1 place in four weeks');
		expect(moved(-1200)).toBe('Down 1,200 places in four weeks');
		expect(moved(0)).toBe('The same place as four weeks ago');
		expect(moved(null)).toBe('');
	});

	test('numbers read naturally', () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 111, 1058].map(ordinal)).toEqual(
			['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '111th', '1,058th']
		);
		expect([1, 59, 100, 729, 1500].map(timeSpan)).toEqual(
			['1 day', '59 days', '3 months', '23 months', '4 years']
		);
	});
});

test('Plugin pages open with their name, a sentence and the plugins next to them, without scripts', async ({
	request
}) => {
	for (const id of ['dataview', 'system3-relay', 'copy-with-footnotes']) {
		const html = await (await request.get(`/plugins/${id}`)).text();
		const { name } = await (await request.get(`/observatory/plugins/${id}.json`)).json();
		expect(html.match(/<h1[^>]*>([^<]*)</)![1], id).toBe(name);
		expect(html.match(/<h1/g), id).toHaveLength(1);
		expect(html, id).toMatch(/data-testid="plugin-headline">\s*\S/);
		expect(html, id).toContain('aria-current="true"');
		expect(html, id).not.toMatch(/NaN|undefined|Infinity/);
	}
});

test('Every kind of plugin page fits a phone', async ({ page, request }) => {
	await page.setViewportSize({ width: 360, height: 780 });
	const read = async (file: string) =>
		Object.keys((await (await request.get(`/observatory/${file}.json`)).json()).plugins);
	const departed = await read('departed-plugins');
	const uncategorized = await read('uncategorized-plugins');
	const ids = ['templater-obsidian', 'copy-with-footnotes', departed[0], uncategorized[0]];
	for (const id of ids.filter(Boolean)) {
		await page.goto(`/plugins/${id}`);
		await expect(page.getByTestId('plugin-facts')).toBeVisible();
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
			id
		).toBeLessThanOrEqual(360);
	}
});
