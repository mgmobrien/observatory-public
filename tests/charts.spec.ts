import { test, expect } from '@playwright/test';
import {
	availableRanges,
	buckets,
	bucketsBefore,
	buildSeries,
	knownDays,
	lineValues,
	runningValues,
	sumRange,
	toDate,
	toDay
} from '../src/lib/downloads/series';
import { changeTone, compareText, typicalChange, typicalText } from '../src/lib/downloads/change';
import { keptNote, keptNotes } from '../src/lib/downloads/notes';
import { KeptVersions, decodeDownloads } from '../src/lib/utils/plugin-history';
import { buildReplay, describeReplay, openReplay, playback } from '../src/lib/downloads/replay';
import { buildTrends } from '../src/lib/downloads/trends';
import { KNOWN } from './listed';

/** Recorded totals for daily downloads from January 1, 2026. null is a day without a record. */
function record(growth: Array<number | null>, total = 1000) {
	const start = toDay('2026-01-01');
	const points = [{ date: '2026-01-01', count: total }];
	growth.forEach((value, i) => {
		if (value === null) return;
		total += value;
		points.push({ date: toDate(start + 1 + i), count: total });
	});
	return points;
}
const steady = (days: number, value = 100): number[] => new Array(days).fill(value);

test.describe('Download series', () => {
	test('a missing day is shared out over the gap and marked, never zero', () => {
		const series = buildSeries(record([...steady(10), null, 300, ...steady(5)]))!;
		expect(series.daily.slice(10, 12)).toEqual([150, 150]);
		expect(series.estimated).toEqual([10]);
	});

	test('single days are left out when one late count covers more than three', () => {
		const days = (missing: number, late: number) =>
			knownDays(buildSeries(record([...steady(10), ...new Array(missing).fill(null), late, ...steady(5)]))!);
		// Close enough for a day or two
		expect(days(2, 270)).not.toContain(null);
		const known = days(6, 200);
		expect(known.filter((value) => value === null)).toHaveLength(7);
		expect(known.slice(-5)).not.toContain(null);
		expect(known.slice(0, 9)).not.toContain(null);
	});

	test('a long gap stays unknown', () => {
		const series = buildSeries(record([...steady(5), ...new Array(20).fill(null), 900, 100]))!;
		expect(series.daily.slice(5, 26)).toEqual(new Array(21).fill(null));
		expect(sumRange(series, 'week').compared).toBeNull();
	});

	test('a late count is split over the two days it covers', () => {
		const series = buildSeries(record([...steady(20), 0, 210, ...steady(10)]))!;
		expect(series.daily.slice(20, 22)).toEqual([105, 105]);
		expect(series.estimated).toEqual([20, 21]);
		expect(series.unknown).toEqual([]);
	});

	test('a count that never caught up is unknown, not zero', () => {
		const series = buildSeries(record([...steady(20), 0, ...steady(3)]))!;
		expect(series.unknown).toEqual([20]);
		expect(buckets(series, 'week').map(({ value }) => value)).toEqual([
			100, 100, 100, null, 100, 100, 100
		]);
		// The average and the comparison leave the day out, so no fall is claimed for the week
		expect(lineValues(series, 'month', 1)).toEqual([100]);
		expect(sumRange(series, 'week')).toEqual({
			value: 600,
			compared: { value: 600, previous: 600, skipped: 1 }
		});
	});

	test('a count that caught up days later is not estimated on top of that', () => {
		const series = buildSeries(record([...steady(20), 0, 100, 100, 200]))!;
		expect(series.daily.slice(-4)).toEqual([100, 100, 100, 100]);
		expect(series.estimated).toEqual([20, 23]);
		expect(series.unknown).toEqual([]);
		expect(series.uncounted).toEqual([]);
		expect(lineValues(series, 'month', 1)).toEqual([100]);
		// Still the same on the days that follow
		const later = buildSeries(record([...steady(20), 0, 100, 100, 200, ...steady(5)]))!;
		expect(later.daily.slice(20)).toEqual(steady(9));
	});

	test('a count that caught up at once is not given to an earlier missed day', () => {
		const series = buildSeries(record([...steady(20), 0, 100, 0, 200, ...steady(5)]))!;
		expect(series.unknown).toEqual([20]);
		expect(series.daily.slice(21, 24)).toEqual([100, 100, 100]);
	});

	test('a release after a missed day keeps its downloads', () => {
		const series = buildSeries(record([...steady(20), 0, 100, 100, 220, 190, 160, ...steady(4)]))!;
		expect(series.unknown).toEqual([20]);
		expect(series.daily.slice(23, 26)).toEqual([220, 190, 160]);
	});

	test('a week that missed a day is estimated from the others, but never added to a sum', () => {
		const growth: number[] = steady(371);
		growth[368] = 0;
		const series = buildSeries(record(growth))!;
		expect(series.weekly.at(-1)).toBe(600);
		expect(series.uncounted).toEqual([[52, 1]]);
		expect(buckets(series, 'year').at(-1)).toMatchObject({
			value: 700,
			estimated: true,
			counted: { downloads: 600, days: 6 }
		});
		expect(buckets(series, 'year').at(-2)).toMatchObject({ value: 700, estimated: false });
		expect(lineValues(series, 'year', 2)).toEqual([700, 700]);
		expect(sumRange(series, 'week').value).toBe(600);

		// Its share of all downloads stays the same as when every day was counted
		const other = buildSeries(record(steady(371, 300)))!;
		const { all } = buildTrends(
			[
				{ id: 'a', name: 'A', series },
				{ id: 'b', name: 'B', series: other }
			],
			series.end
		);
		expect(lineValues(all, 'year', 2)).toEqual([2800, 2800]);
	});

	test('a quiet plugin can have a day without downloads', () => {
		const series = buildSeries(record([3, 0, 2, 5, 0, 0, 4, 1, 2, 3]))!;
		expect(series.daily).toEqual([3, 0, 2, 5, 0, 0, 4, 1, 2, 3]);
		expect(series.unknown).toEqual([]);
	});

	test('a lowered total leaves that day unknown', () => {
		const series = buildSeries(record([...steady(10), -500, ...steady(5)]))!;
		expect(series.daily[10]).toBeNull();
		expect(series.steps).toEqual([{ date: '2026-01-12', change: -500 }]);
	});

	test('versions that leave the counts stay in the running total, and add nothing when they return', () => {
		const versions = new KeptVersions();
		const entries = [
			{ downloads: 300, updated: 9e12, beta: 200, '1.0': 100 },
			{ downloads: 110, '1.0': 110 },
			{ downloads: 325, beta: 205, '1.0': 120 },
			// A count that goes down is a correction
			{ downloads: 265, beta: 205, '1.0': 60 },
			// It leaves again, and comes back with a count that started over
			{ downloads: 60, '1.0': 60 },
			{ downloads: 65, beta: 5, '1.0': 60 }
		];
		const kept = entries.map((entry) => versions.next(entry));
		expect(kept).toEqual([0, 200, 0, 0, 205, 200]);

		const dates = entries.map((_, i) => toDate(toDay('2026-01-01') + i));
		const history = {
			start: 0,
			counts: [300, -190, 215, -60, -205, 5],
			left: [[1, 200], [2, -200], [4, 205], [5, -5]] as Array<[number, number]>
		};
		const points = decodeDownloads(dates, history);
		expect(points.map(({ count }) => count)).toEqual(entries.map(({ downloads }) => downloads));
		const series = buildSeries(points)!;
		expect(series.daily).toEqual([10, 15, null, 0, 0]);
		expect(series.steps).toEqual([{ date: '2026-01-04', change: -60 }]);
		expect([series.total, series.kept]).toEqual([65, 200]);
		expect(sumRange(series, 'all').value).toBe(265);
		expect(runningValues(series, 'all', 1)).toEqual([265]);
		expect(keptNote('Example', series)).toContain("higher than Obsidian's own 65");

		// However small the difference is, the page shows two totals, so it has to be explained
		const small = { ...series, total: 3_068_462, kept: 1, left: [{ date: '2026-01-02', change: 1 }] };
		expect(keptNote('Example', small)).toContain("1 download is still included here, so this total is higher than Obsidian's own 3,068,462");
		expect(keptNotes([{ name: 'Example', series: small }])).toContain('by 1 for Example');
		expect(keptNote('Example', { ...small, kept: 0, left: [] })).toBeNull();
	});

	test('a one-day jump is reported, but not in the last few days', () => {
		const old = buildSeries(record([...steady(30), 50_000, ...steady(10)]))!;
		expect(old.steps).toEqual([{ date: '2026-02-01', change: 50_000 }]);
		expect(buildSeries(record([...steady(30), 50_000]))!.steps).toEqual([]);
	});

	test('periods add up and compare with the one before', () => {
		const series = buildSeries(record([...steady(60, 100), ...steady(30, 150)]))!;
		expect(sumRange(series, 'week')).toEqual({
			value: 1050,
			compared: { value: 1050, previous: 1050, skipped: 0 }
		});
		expect(sumRange(series, 'month')).toEqual({
			value: 4500,
			compared: { value: 4500, previous: 3000, skipped: 0 }
		});
		expect(sumRange(series, 'all').value).toBe(1000 + 6000 + 4500);
		expect(availableRanges(series)).toEqual(['week', 'month', 'all']);
		const weeks = series.weekly.reduce<number>((sum, value) => sum + value!, 0);
		expect(weeks).toBe(10_500);
	});

	test('a correction does not count as a rise, in any period', () => {
		const growth = [...steady(120), ...steady(40, 90)];
		growth[140] = 500_000;
		const { compared } = buildSeries(record(growth))!;
		expect(compared.month).toEqual({ value: 29 * 90, previous: 19 * 100 + 10 * 90, skipped: 1 });
		expect(compareText(compared.month)).toBe('down 7%, leaving out 1 day');
		expect(compared.year).toBeNull();
	});

	test('days shared out by thirds still add up to their weeks', () => {
		const series = buildSeries(record([...steady(9), null, null, 100, ...steady(9), null, 101]))!;
		const days = series.daily.reduce<number>((sum, value) => sum + value!, 0);
		expect(days).toBe(1000 + 1000 + 1);
		expect(series.weekly.reduce<number>((sum, value) => sum + value!, 0)).toBe(days);
	});

	test('the bars of the period before are the ones the change is worked out from', () => {
		const growth = Array.from({ length: 200 }, (_, i) => 100 + (i % 11));
		const series = buildSeries(record(growth))!;
		for (const range of ['week', 'month', 'quarter'] as const) {
			const bars = bucketsBefore(series, range);
			expect(bars).toHaveLength(buckets(series, range).length);
			expect(bars.reduce((sum, { value }) => sum + value!, 0)).toBe(series.compared[range]!.previous);
			expect(toDay(buckets(series, range)[0].from) - toDay(bars.at(-1)!.to)).toBe(1);
		}
		expect(bucketsBefore(series, 'year')).toEqual([]);
	});

	test('a plugin missing for the last few days stays in the comparison', () => {
		const end = '2026-02-10';
		// Its last count is from February 8, two days earlier
		const missing = buildSeries(record(steady(38, 100)), end)!;
		const present = buildSeries(record(steady(40, 10)), end)!;
		const trends = buildTrends(
			[
				{ id: 'missing', name: 'missing', series: missing },
				{ id: 'present', name: 'present', series: present }
			],
			end
		);
		expect(trends.leaders.month).toEqual(['missing', 'present']);
		expect(lineValues(missing, 'week', 7)).toEqual([100, 100, 100, 100, 100, null, null]);
		expect(lineValues(missing, 'month', 1)).toEqual([100]);
		expect(sumRange(missing, 'week')).toEqual({
			value: 500,
			compared: { value: 500, previous: 500, skipped: 2 }
		});
		expect(trends.all.daily.at(-3)).toBe(110);
		expect(buildSeries(record(steady(33)), end)).toBeNull();
	});

	test('downloads in a long gap count towards a period that holds all of it', () => {
		const gap = [...new Array(20).fill(null), 2100];
		const inside = buildSeries(record([...steady(400), ...gap, ...steady(5)]))!;
		expect(sumRange(inside, 'month').value).toBe(4 * 100 + 2100 + 5 * 100);
		expect(sumRange(inside, 'year').value).toBe((364 - 26) * 100 + 2100 + 5 * 100);
		// Part of this gap came before the month, so its downloads can't be placed
		const across = buildSeries(record([...steady(400), ...gap, ...steady(15)]))!;
		expect(sumRange(across, 'month')).toMatchObject({ value: 1500, compared: null });
	});

	test('a running total ends on the sum of its period', () => {
		const gap = [...new Array(20).fill(null), 2100];
		const series = buildSeries(record([...steady(400), ...gap, ...steady(5)]))!;
		const month = runningValues(series, 'month', 30);
		expect(month.at(-1)).toBe(sumRange(series, 'month').value);
		// Four known days, then a long gap whose downloads count on the day the counts came back
		expect(month.slice(2, 25)).toEqual([300, ...new Array(21).fill(400), 2500]);
		expect(runningValues(series, 'year', 52).at(-1)).toBe(sumRange(series, 'year').value);

		const young = runningValues(buildSeries(record(steady(10)))!, 'month', 30);
		expect(young.slice(0, 20)).toEqual(new Array(20).fill(null));
		expect(young.slice(20, 22)).toEqual([100, 200]);
	});

	test('the running total of all time gives the recorded totals', () => {
		const points = record([...steady(10), -500, ...steady(10)]);
		const series = buildSeries(points)!;
		const totals = runningValues(series, 'all', series.weekly.length);
		expect(totals).toEqual([7, 14, 21].map((day) => points[day].count));
	});

	test('each period has its own ranking', () => {
		const end = '2026-02-10';
		const plugin = (id: string, growth: number[], total: number) => {
			const series = buildSeries(record(growth, total), end);
			return series ? [{ id, name: id, series }] : [];
		};
		const trends = buildTrends(
			[
				...plugin('veteran', steady(40, 10), 1_000_000),
				...plugin('surging', [...steady(30, 5), ...steady(10, 90)], 0),
				...plugin('gone', steady(20, 500), 0)
			],
			end
		);
		expect(trends.leaders.week).toEqual(['surging', 'veteran']);
		expect(trends.leaders.all).toEqual(['veteran', 'surging']);
	});
});

const chart = '[role=img]';

test('A plugin page draws its chart without scripts', async ({ request }) => {
	const html = await (await request.get(`/plugins/${KNOWN.id}`)).text();
	const section = html.slice(html.indexOf('downloads-title'));
	expect(section).toContain('downloads in the last 12 months');
	expect(section.match(/<rect /g)!.length).toBeGreaterThan(40);
});

test('The period buttons change a plugin page', async ({ page }) => {
	await page.goto(`/plugins/${KNOWN.id}`, { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=downloads-title]');
	await section.getByRole('button', { name: 'Month', exact: true }).click();
	await expect(section.locator('h2')).toContainText('downloads in the last 30 days');
	await section.getByRole('button', { name: 'All time' }).click();
	await expect(section.locator('h2')).toContainText('downloads in total, counted since');
	// The chart of versions, one view further, draws the total
	await expect(section.getByRole('button', { name: 'Running total' })).toHaveCount(0);
	await page.locator('#charts').getByRole('button', { name: 'Versions' }).click();
	await expect(section).toBeHidden();
	await expect(page.locator('#versions').getByRole('button', { name: 'Total', exact: true })).toBeVisible();
});

test('The table on a category page picks the lines in its chart', async ({ page }) => {
	await page.goto('/categories/text-editing', { waitUntil: 'networkidle' });
	const section = page.locator('section[aria-labelledby=trends-title]');
	await section.getByRole('button', { name: 'All time' }).click();
	await expect(section.locator('ol a')).toHaveCount(6);
	const first = await section.locator('ol a').first().innerText();
	await section.locator(chart).hover();
	await expect(section.locator(chart)).toContainText('Week to');
	await expect(section.locator(chart).locator('li')).toHaveCount(6);
	await page.getByRole('button', { name: `Show ${first} in the chart` }).click();
	await expect(section.locator('ol a')).toHaveCount(5);
	await section.getByRole('button', { name: 'Show the most downloaded again' }).click();
	await expect(section.locator('ol a')).toHaveCount(6);
});

test('The headings of the table on a category page sort it', async ({ page }) => {
	await page.goto('/categories/text-editing', { waitUntil: 'networkidle' });
	const table = page.locator('table').filter({ has: page.getByRole('button', { name: 'Total downloads' }) });
	const heading = (name: string) => table.getByRole('button', { name });
	const column = async (at: number) =>
		(await table.locator(`tbody tr td:nth-child(${at})`).allInnerTexts()).map((text) => Number(text.replace(/\D/g, '')));
	const falling = (numbers: number[]) => [...numbers].sort((a, b) => b - a);

	await expect(heading('Last 7 days')).toContainText('↓');
	expect(await column(3)).toEqual(falling(await column(3)));

	await heading('Total downloads').click();
	await expect(heading('Total downloads')).toContainText('↓');
	await expect(heading('Last 7 days')).toContainText('↕');
	expect(await column(2)).toEqual(falling(await column(2)));

	await heading('Total downloads').click();
	await expect(heading('Total downloads')).toContainText('↑');
	expect(await column(2)).toEqual(falling(await column(2)).reverse());

	await heading('Name').click();
	await expect(heading('Name')).toContainText('↑');

	// What wasn't counted is unknown, so it is never among the lowest
	await page.getByRole('button', { name: /^Show all/ }).click();
	const rows = await table.locator('tbody tr').count();
	expect(rows).toBeGreaterThan(20);
	// Most nights some plugin here has no count yet
	const uncounted = await table.getByText('Not counted').count();
	for (const arrow of ['↓', '↑']) {
		await heading('Last 7 days').click();
		await expect(heading('Last 7 days')).toContainText(arrow);
		if (uncounted) await expect(table.locator('tbody tr').last()).toContainText('Not counted');
	}
});

test('Chart pages fit a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	for (const path of ['/', '/plugins/dataview', '/plugins/obsidian-linter']) {
		await page.goto(path);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	}
});

test('A day without a count is left out of both weeks when they are compared', () => {
	// 15 totals make 14 days of 100 downloads. The total stands still on day 12 and never catches up.
	const totals = Array.from({ length: 15 }, (_, i) => 10_000 + 100 * (i > 11 ? i - 1 : i));
	const series = buildSeries(
		totals.map((count, i) => ({ date: toDate(toDay('2026-12-01') + i), count }))
	)!;
	expect(sumRange(series, 'week').value).toBe(600);
	expect(series.compared.week).toEqual({ value: 600, previous: 600, skipped: 1 });
	expect(compareText(series.compared.week)).toBe('about the same, leaving out 1 day');
});

test('Colors follow the size of a change, and the line beside them says what was typical', () => {
	const tones = [-0.34, -0.18, -0.08, -0.03, 0.002, 0.03, 0.08, 0.18, 1.73].map((change) => changeTone(change));
	expect(new Set(tones).size).toBe(9);
	expect(changeTone(-0.0451)).toBe(changeTone(-0.05));
	expect(changeTone(null)).toBe(changeTone(0));
	// Most plugins change by more than 30% over a year
	expect(changeTone(0.9, 'year')).toBe(changeTone(0.3));
	expect(changeTone(0.3, 'year')).toBe(changeTone(0.1));

	const weeks = (changes: number[]) =>
		changes.map((change) => ({ value: 1000 * (1 + change), previous: 1000, skipped: 0 }));
	const falling = typicalChange(weeks([...steady(40, -0.05), ...steady(20, 0.5)]))!;
	expect(typicalText(falling)).toBe('Most plugins are down this week, and the typical one fell 5%.');
	const even = typicalChange(weeks([...steady(30, -0.05), ...steady(30, 0.05)]))!;
	expect(typicalText(even)).toBe(
		'About as many plugins are up as down this week, and the typical one barely changed.'
	);
	// Small plugins don't count, and a handful can't say what is typical
	expect(typicalChange([...weeks(steady(49, 0.1)), { value: 90, previous: 10, skipped: 0 }])).toBeNull();
});

test('The axis goes back to numbers after showing shares', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const chart = page.locator('main');
	const axis = chart.locator('span.right-full');
	await chart.getByRole('button', { name: 'Share', exact: true }).first().click();
	await expect(axis.first()).toContainText('%');
	await chart.getByRole('button', { name: /^Per (week|day)$/ }).first().click();
	await expect(axis.first()).not.toContainText('%');
	await chart.getByRole('button', { name: 'Share', exact: true }).first().click();
	await expect(axis.first()).toContainText('%');
});

test('A replay ranks each week, adds up a running total and names who was ahead', () => {
	const series = (perDay: number[], start: string) => {
		let count = 0;
		const points = [{ date: start, count }];
		perDay.forEach((downloads, i) =>
			points.push({ date: toDate(toDay(start) + i + 1), count: (count += downloads) })
		);
		return buildSeries(points)!;
	};
	const end = '2026-12-22';
	const start = toDate(toDay(end) - 21);
	const days = (...weeks: number[]) => weeks.flatMap((week) => new Array(7).fill(week));
	const steady = { id: 'steady', name: 'Steady', series: series(days(20, 20, 20), start) };
	const late = { id: 'late', name: 'Late', series: series(days(50, 60), toDate(toDay(end) - 14)) };
	const replay = buildReplay([steady, late], end);
	const { plugins } = replay;
	expect(new Set(plugins.map(({ color }) => color)).size).toBe(2);

	const running = playback(plugins, 'running', 'year');
	expect(running.frames.map((bars) => bars.map(({ id, value }) => `${id} ${value}`))).toEqual([
		['steady 140'],
		['late 350', 'steady 280'],
		['late 770', 'steady 420']
	]);
	expect(running.overtaking).toEqual({ index: 1, by: 'late', from: 'steady' });
	expect(describeReplay(replay, running, 'running', 'year')).toBe(
		'Late moved past Steady into first place by Dec 15, 2026, and has stayed there.'
	);

	const long = (id: string, name: string, ...perDay: number[]) => ({
		id,
		name,
		series: series(
			perDay.flatMap((downloads) => new Array(28).fill(downloads)),
			toDate(toDay(end) - 28 * perDay.length)
		)
	});
	const pair = buildReplay([long('a', 'A', 10, 40), long('b', 'B', 20, 20)], end);
	const perStep = playback(pair.plugins, 'period', 'year');
	expect(perStep.values.get('a')).toEqual([280, 1120]);
	expect(describeReplay(pair, perStep, 'period', 'year')).toBe(
		'B and A each had the most downloads in 1 of these 2 four-week periods.'
	);
	// All time goes in steps of four weeks for running totals, and of thirteen otherwise
	expect(playback(pair.plugins, 'running', 'all').values.get('a')).toEqual([280, 1400]);
	expect(playback(pair.plugins, 'period', 'all').frames).toHaveLength(0);
	expect(openReplay(pair).bars[0]).toMatchObject({ name: 'A', value: 1400 });
});

test('The replay plays, stops, follows the slider and changes the period', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const replay = page.getByTestId('leaders-replay');
	const date = replay.getByTestId('replay-date');
	const slider = replay.getByRole('slider', { name: 'Date' });
	await expect(replay.getByRole('listitem')).toHaveCount(8);
	const newest = await date.innerText();

	await replay.getByRole('button', { name: 'Play' }).click();
	await expect(date).not.toHaveText(newest);
	await replay.getByRole('button', { name: 'Pause' }).click();
	const paused = await date.innerText();
	await page.waitForTimeout(600);
	await expect(date).toHaveText(paused);

	await slider.press('End');
	await expect(date).toHaveText(newest);
	await slider.press('ArrowLeft');
	await expect(date).not.toHaveText(newest);
	await replay.getByRole('button', { name: 'Per three months' }).click();
	await expect(date).toHaveText(newest.replace('Up to', 'Three months to'));
	await replay.getByRole('button', { name: 'Year' }).click();
	await expect(date).toHaveText(newest.replace('Up to', 'Four weeks to'));
	await replay.getByRole('button', { name: 'Running total' }).click();
	await replay.getByRole('button', { name: 'All time' }).click();
	await expect(date).toHaveText(newest);
	await slider.press('Home');
	await expect(date).toContainText('2020');
});

test('Plugins that change places in the replay slide past each other', async ({ page }) => {
	await page.goto('/leaders', { waitUntil: 'networkidle' });
	const replay = page.getByTestId('leaders-replay');
	const list = replay.getByRole('list');
	// A browser drops the movement of a row that is taken out and put in elsewhere, so the row jumps
	await list.evaluate((element) => {
		new MutationObserver((changes) => {
			const moved = changes.filter(({ removedNodes }) => removedNodes.length).length;
			element.dataset.moved = String(Number(element.dataset.moved ?? 0) + moved);
		}).observe(element, { childList: true });
	});
	await replay.getByRole('button', { name: 'Play' }).click();
	await expect(list.locator('[data-lifted]').first()).toBeAttached({ timeout: 15_000 });
	await page.waitForTimeout(3000);
	expect(Number((await list.getAttribute('data-moved')) ?? 0)).toBe(0);

	// At rest, the rows are read from first to last
	await replay.getByRole('button', { name: 'Pause' }).click();
	await expect
		.poll(async () => {
			const tops = await list.getByRole('listitem').evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().top));
			return tops.length === 8 && tops.every((top, i) => !i || top > tops[i - 1]);
		})
		.toBe(true);
});

test('The replay starts, and changes its view, with every row in place', async ({ page }) => {
	const begin = async (press: string) => {
		await page.goto('/leaders', { waitUntil: 'networkidle' });
		const replay = page.getByTestId('leaders-replay');
		await replay.getByRole('list').evaluate((list) => {
			const seen = { lifted: 0, between: 0, frames: 0 };
			Object.assign(window, { seen });
			const top = () => list.getBoundingClientRect().top;
			const look = () => {
				const rows = [...list.children].filter((row) => getComputedStyle(row).visibility === 'visible');
				seen.lifted += rows.filter((row) => row.hasAttribute('data-lifted')).length;
				seen.between += rows.filter((row) => (row.getBoundingClientRect().top - top()) % 44 > 0.5).length;
				seen.frames++;
				if (seen.frames < 12) requestAnimationFrame(look);
			};
			// Counted from the moment the rows of the earlier weeks are there
			new MutationObserver((_, observer) => {
				observer.disconnect();
				requestAnimationFrame(look);
			}).observe(list, { childList: true });
		});
		await replay.getByRole('button', { name: press }).click();
		await expect.poll(() => page.evaluate(() => (window as any).seen.frames)).toBe(12);
		expect(await page.evaluate(() => (window as any).seen)).toEqual({ lifted: 0, between: 0, frames: 12 });
	};
	await begin('Play');
	await begin('Year');
	await begin('Per three months');
});

test('The replay says when the earlier weeks do not load, and tries again', async ({ page }) => {
	await page.route('**/replay/*.json*', (route) => route.abort());
	await page.goto('/categories/ai-assistance', { waitUntil: 'networkidle' });
	const replay = page.getByTestId('leaders-replay');
	await replay.getByRole('button', { name: 'Play' }).click();
	await expect(replay.getByRole('alert')).toContainText("didn't load");
	await page.unroute('**/replay/*.json*');
	await replay.getByRole('button', { name: 'Play' }).click();
	await expect(replay.getByRole('button', { name: 'Pause' })).toBeVisible();
	await expect(replay.getByRole('alert')).toHaveCount(0);
});
