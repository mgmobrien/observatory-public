/**
 * The downloads of many plugins added up into one line, for "All downloads" on the homepage.
 *
 * - Plugins that have left Obsidian's list count for the time they were in it. Without them, earlier
 *   years would look smaller and the growth larger than it was.
 * - A plugin's day without a count takes the average of its days around it, and so does a one-day jump
 *   that looks like a correction. Otherwise a day that Obsidian missed for many plugins at once would
 *   look like a fall.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { countedWeeks, pluginWeeks } from '../category-growth';
import { withKept, type DownloadPoint } from '../utils/plugin-history';
import { RANGE_DAYS, buildSeries, isByWeek, toDate, toDay, weeklyTotals } from './series';

type Values = Array<number | null>;
type AllRange = 'month' | 'quarter' | 'year' | 'all';

export interface AllDownloads {
	/** In the period. For all time, everything that Obsidian ever counted. */
	value: number;
	/** In the period before. Missing for all time, and when nothing was counted then. */
	previous?: number;
	/** Downloads in the week up to each point, for the period before and this one */
	weeks: Values;
	/** Added up since the period began */
	running: Values;
}

/** One plugin, or several added up. All lists end on the same day. */
export interface DownloadSums {
	days: number[];
	weeks: number[];
	/** Everything counted by the end of each week */
	totals: number[];
	total: number;
}

/** Enough for the week up to each day of two quarters */
const DAYS = 2 * RANGE_DAYS.quarter + 6;
/** Days on each side of an unknown one that it is estimated from */
const AROUND = 3;

function pluginDays(points: DownloadPoint[], end: string): number[] {
	const days = new Array<number>(DAYS).fill(0);
	const last = points[points.length - 1].date;
	if (toDay(end) - toDay(last) >= DAYS) return days;
	const series = buildSeries(points)!;
	const jumps = new Set(series.steps.filter(({ change }) => change > 0).map(({ date }) => date));
	const at = (i: number) => toDate(toDay(last) - (series.daily.length - 1 - i));
	const unknown = new Set(series.unknown);
	const known = series.daily.map((value, i) => (unknown.has(i) || jumps.has(at(i)) ? null : value));
	const offset = DAYS - (toDay(end) - toDay(last)) - known.length;
	known.forEach((value, i) => {
		if (offset + i < 0) return;
		if (value !== null) days[offset + i] = value;
		else {
			const near = known.slice(Math.max(0, i - AROUND), i + AROUND + 1).filter((one): one is number => one !== null);
			days[offset + i] = near.length ? near.reduce((sum, one) => sum + one, 0) / near.length : 0;
		}
	});
	return days;
}

export function sumsOf(points: DownloadPoint[], dates: string[]): DownloadSums {
	const end = dates[dates.length - 1];
	const length = countedWeeks(dates).length;
	const totals = new Array<number>(length).fill(0);
	if (!points.length) return { days: new Array(DAYS).fill(0), weeks: [...totals], totals, total: 0 };
	const last = points[points.length - 1];
	// The last count stands for every week since
	const own = weeklyTotals(last.date === end ? points : [...points, { ...last, date: end }]);
	own.slice(-length).forEach((value, i, { length: count }) => (totals[length - count + i] = value));
	// Also for a plugin that was counted once
	totals[length - 1] = withKept(last);
	return {
		days: pluginDays(points, end),
		weeks: pluginWeeks(points, end, length).map((value) => value ?? 0),
		totals,
		total: withKept(last)
	};
}

export function addSums(all: DownloadSums[], dates: string[]): DownloadSums {
	const length = countedWeeks(dates).length;
	const sums: DownloadSums = {
		days: new Array(DAYS).fill(0),
		weeks: new Array(length).fill(0),
		totals: new Array(length).fill(0),
		total: 0
	};
	for (const one of all) {
		for (const list of ['days', 'weeks', 'totals'] as const) one[list].forEach((value, i) => (sums[list][i] += value));
		sums.total += one.total;
	}
	return sums;
}

const add = (values: Values) => values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
function addedUp(values: Values): number[] {
	let sum = 0;
	return values.map((value) => Math.round((sum += value ?? 0)));
}

export function allDownloads(
	{ days, weeks, totals, total }: DownloadSums,
	dates: string[],
	range: AllRange
): AllDownloads {
	const counted = countedWeeks(dates);
	const known: Values = weeks.map((value, i) => (counted[i] ? Math.round(value) : null));
	if (range === 'all') return { value: total, weeks: known, running: totals };
	const size = isByWeek(range) ? RANGE_DAYS[range] / 7 : RANGE_DAYS[range];
	const each: Values = isByWeek(range) ? known : days;
	const before = each.slice(-2 * size, -size);
	const now = each.slice(-size);
	const previous = Math.round(add(before));
	const isKnown = previous > 0 && before.length === size && ![...before, ...now].includes(null);
	return {
		value: Math.round(add(now)),
		...(isKnown && { previous }),
		weeks: isByWeek(range)
			? known.slice(-2 * size)
			: days.slice(-2 * size).map((_, i, { length }) => {
					const to = days.length - length + i + 1;
					return Math.round(add(days.slice(to - 7, to)));
				}),
		running: addedUp(now)
	};
}
