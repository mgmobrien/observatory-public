/**
 * How the categories changed beside each other: downloads a week since the first count, with each
 * plugin in one category only. Used by the build script, CategoryGrowth.svelte and the link picture.
 *
 * - Everywhere else a plugin counts in every category that lists it. Shares of a whole only add up
 *   when each plugin is counted once, so here it stands in its main category.
 * - Plugins that have left Obsidian's list are counted for the time they were in it. Without them, about
 *   an eighth of the downloads of 2022 would be missing.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { MAX_LINES } from './downloads/colors';
import {
	buildSeries,
	steadyWeeks,
	toDate,
	toDay,
	type DownloadSeries
} from './downloads/series';
import type { DownloadPoint } from './utils/plugin-history';

export const GROWTH_RANGES = ['half', 'year', '3-years', 'all'] as const;
export type GrowthRange = (typeof GROWTH_RANGES)[number];
export const GROWTH_VIEWS = ['share', 'downloads', 'rank'] as const;
export type GrowthView = (typeof GROWTH_VIEWS)[number];
export const GROWTH_OPENING: GrowthRange = 'all';

/** Null for as many weeks as there are */
const WEEKS: Record<GrowthRange, number | null> = { half: 26, year: 52, '3-years': 156, all: null };
/** Single weeks jump about, which hides what a chart of years is about */
const STEP_WEEKS: Record<GrowthRange, number> = { half: 1, year: 1, '3-years': 4, all: 4 };
/** Categories trade places by chance even in single months, so ranks take longer steps */
const RANK_STEP_WEEKS: Record<GrowthRange, number> = { half: 2, year: 4, '3-years': 13, all: 13 };
/** Weeks at both ends of a period that its changes are measured between */
const ENDS = 4;
/** A week with fewer counted days says too little */
const LEAST_DAYS = 4;
/** Gaps up to this long are filled in from the counts on both sides (see series.ts) */
const LONGEST_FILLED = 8;

type Values = Array<number | null>;

export interface GrowthLeader {
	id: string;
	name: string;
	/** Of the category's downloads in the last four weeks, from 0 to 1 */
	share: number;
}

export interface GrowthCategory {
	id: string;
	name: string;
	/** Largest first */
	leaders: GrowthLeader[];
}

/** Downloads a week by category id, oldest first. null where nothing was counted. */
export type GrowthWeeks = Record<string, Values>;

export interface GrowthSteps {
	/** Last day of each step */
	dates: string[];
	/** Weeks in a step */
	size: number;
	/** Downloads a week, on average over the step */
	values: Record<string, Values>;
}

/** What the page holds. The other periods come from periods/category-growth.json. */
export interface CategoryGrowth {
	end: string;
	/** The most downloaded first, by the last four weeks */
	categories: GrowthCategory[];
	opening: GrowthSteps;
	changes: ShareChange[];
}

export interface GrowthPlugin {
	id: string;
	name: string;
	category: string;
	points: DownloadPoint[];
	/** Departed plugins count, but nobody is sent to one as the leader of a category */
	listed: boolean;
}

/** Whole weeks that end on the last recorded day */
export const countWeeks = (dates: string[]) =>
	Math.floor((toDay(dates[dates.length - 1]) - toDay(dates[0])) / 7);

/** Which weeks have enough counted days, the newest last */
export function countedWeeks(dates: string[]): boolean[] {
	const end = toDay(dates[dates.length - 1]);
	const length = countWeeks(dates);
	const days = new Array(length).fill(0);
	dates.slice(1).forEach((date, i) => {
		const [from, to] = [toDay(dates[i]), toDay(date)];
		if (to - from > LONGEST_FILLED) return;
		for (let day = from + 1; day <= to; day++) {
			const week = length - 1 - Math.floor((end - day) / 7);
			if (week >= 0) days[week]++;
		}
	});
	return days.map((count) => count >= LEAST_DAYS);
}

/**
 * One plugin's downloads in each of the last `length` weeks up to `end`, without the one-day jumps
 * that look like corrections. Also for a plugin whose last count is long ago.
 */
export function pluginWeeks(points: DownloadPoint[], end: string, length: number): Values {
	const weeks: Values = new Array(length).fill(null);
	if (!points.length) return weeks;
	const last = toDay(end);
	const ago = Math.floor((last - toDay(points[points.length - 1].date)) / 7);
	const series: DownloadSeries | null = buildSeries(points, toDate(last - 7 * ago));
	if (!series) return weeks;
	const own = steadyWeeks(series);
	own.forEach((value, i) => {
		const at = length - ago - own.length + i;
		if (at >= 0) weeks[at] = value;
	});
	for (const { date, change } of series.steps) {
		const at = length - 1 - Math.floor((last - toDay(date)) / 7);
		if (change > 0 && at >= 0 && weeks[at] !== null) weeks[at] = Math.max(0, weeks[at]! - change);
	}
	return weeks;
}

const mean = (values: Values): number | null => {
	const known = values.filter((value): value is number => value !== null);
	return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
};

/** Averages weeks into the steps that a chart draws, counted back from the newest week */
export function growthSteps(
	weeks: GrowthWeeks,
	end: string,
	range: GrowthRange,
	view: GrowthView = 'share'
): GrowthSteps {
	const size = (view === 'rank' ? RANK_STEP_WEEKS : STEP_WEEKS)[range];
	const available = Math.max(...Object.values(weeks).map((values) => values.length));
	const count = Math.floor(Math.min(WEEKS[range] ?? available, available) / size);
	const from = available - count * size;
	return {
		size,
		dates: Array.from({ length: count }, (_, i) => toDate(toDay(end) - 7 * size * (count - 1 - i))),
		values: Object.fromEntries(
			Object.entries(weeks).map(([id, values]) => [
				id,
				Array.from({ length: count }, (_, i) => {
					const value = mean(values.slice(from + i * size, from + (i + 1) * size));
					return value === null ? null : Math.round(value);
				})
			])
		)
	};
}

export interface ShareChange {
	id: string;
	/** From 0 to 1 */
	from: number;
	to: number;
}

/** Each category's share at both ends of a period, the biggest gain first */
export function shareChanges({ values, size }: GrowthSteps): ShareChange[] {
	const steps = Math.max(1, Math.round(ENDS / size));
	const ids = Object.keys(values);
	const sums = ids.map((id) => {
		const known = values[id].filter((value): value is number => value !== null);
		const sum = (part: number[]) => part.reduce((all, value) => all + value, 0);
		return [sum(known.slice(0, steps)), sum(known.slice(-steps))];
	});
	const [from, to] = [0, 1].map((at) => sums.reduce((all, one) => all + one[at], 0) || 1);
	return ids
		.map((id, i) => ({ id, from: sums[i][0] / from, to: sums[i][1] / to }))
		.sort((a, b) => b.to - b.from - (a.to - a.from));
}

/** Places by step, 1 for the most downloads. null where nothing was counted. */
export function ranks({ values }: GrowthSteps): Record<string, Values> {
	const ids = Object.keys(values);
	const places: Record<string, Values> = Object.fromEntries(ids.map((id) => [id, []]));
	for (let i = 0; i < (values[ids[0]]?.length ?? 0); i++) {
		for (const id of ids) {
			const own = values[id][i];
			// One without any downloads yet has no place
			places[id].push(own ? 1 + ids.filter((other) => (values[other][i] ?? 0) > own).length : null);
		}
	}
	return places;
}

/** The categories in color when the chart opens */
export const openingCategories = ({ categories }: Pick<CategoryGrowth, 'categories'>) =>
	categories.slice(0, MAX_LINES).map(({ id }) => id);

export const shareText = (share: number) =>
	share > 0 && share < 0.01 ? 'under 1%' : `${Math.round(100 * share)}%`;

export function buildCategoryGrowth(
	dates: string[],
	names: Array<{ id: string; name: string }>,
	plugins: GrowthPlugin[]
): { growth: CategoryGrowth; weeks: GrowthWeeks } {
	const end = dates[dates.length - 1];
	const counted = countedWeeks(dates);
	const length = counted.length;
	const weeks: GrowthWeeks = Object.fromEntries(
		names.map(({ id }) => [id, counted.map((known) => (known ? 0 : null))])
	);
	const recent = new Map<string, Array<{ id: string; name: string; value: number }>>();
	for (const { id, name, category, points, listed } of plugins) {
		const line = weeks[category];
		if (!line) throw new Error(`${id} is in an unknown category: ${category}`);
		const own = pluginWeeks(points, end, length);
		own.forEach((value, i) => {
			if (value !== null && line[i] !== null) line[i]! += value;
		});
		const value = own.slice(-ENDS).reduce((sum: number, week) => sum + (week ?? 0), 0);
		if (listed && value) recent.set(category, [...(recent.get(category) ?? []), { id, name, value }]);
	}
	const lately = (id: string) =>
		weeks[id].slice(-ENDS).reduce((sum: number, week) => sum + (week ?? 0), 0);
	const opening = growthSteps(weeks, end, GROWTH_OPENING);
	return {
		weeks,
		growth: {
			end,
			categories: names
				.filter(({ id }) => weeks[id].some((week) => week))
				.map(({ id, name }) => ({
					id,
					name,
					leaders: (recent.get(id) ?? [])
						.sort((a, b) => b.value - a.value)
						.slice(0, 3)
						.map(({ value, ...plugin }) => ({ ...plugin, share: +(value / lately(id)).toFixed(3) }))
				}))
				.sort((a, b) => lately(b.id) - lately(a.id)),
			opening,
			changes: shareChanges(opening)
		}
	};
}
