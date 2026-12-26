/**
 * What the chart that compares plugins draws. Each view turns the same weeks into heights, value
 * lines and words, so that ChartFrame can draw all of them.
 */
import { formatCompact, formatCount, valueTicks } from './downloads/axis';
import { percentText } from './downloads/change';
import { MONTH_DAYS, NEXT_WEEKS, type ComparedPlugin, type Track } from './next-plugins';
import { ordinal } from './plugin-opening';

export const VIEWS = ['share', 'downloads', 'growth', 'rank'] as const;
export type View = (typeof VIEWS)[number];

export const VIEW_LABELS: Record<View, string> = {
	downloads: 'Downloads',
	growth: 'Growth',
	rank: 'Rank',
	share: 'Share'
};

export const RANGES = ['month', 'half', 'year', 'all'] as const;
export type Range = (typeof RANGES)[number];
export const COMPARE_RANGE_LABELS: Record<Range, string> = {
	month: 'Month',
	half: '6 months',
	year: 'Year',
	all: 'All time'
};
/** The page comes with half a year. The other ranges are cut from what `LongTracks` holds. */
export const rangeSource = (range: Range): 'page' | 'month' | 'all' =>
	range === 'half' ? 'page' : range === 'month' ? 'month' : 'all';
/** Steps in a range, or null for as many as there are */
export const RANGE_STEPS: Record<Range, number | null> = {
	month: MONTH_DAYS,
	half: NEXT_WEEKS,
	year: 52,
	all: null
};

type Weeks = Array<number | null>;
/** A plugin with its values in the range that is shown: one a week, or one a day for a month */
export interface Compared extends Track {
	id: string;
	categories: string[];
}

/** Past this ratio between the largest and smallest line, the smallest would lie on the axis */
const WIDE_RATIO = 12;
/** Growth from fewer downloads than this is mostly chance */
const MIN_BASE = { week: 20, day: 3 };
/** A growth chart with fewer steps than this says little */
const MIN_GROWTH_STEPS = 8;
/** Below this share of its category, a plugin would be a hairline */
const MIN_SHARE = 0.01;

const RANK_LINES = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000];
const GROWTH_LINES = [1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8, 16, 32, 64, 128, 256];

/** Lines a list up with the newest step, with null for steps before the plugin was counted */
export const lineUp = (weeks: Weeks, length: number): Weeks => [
	...new Array(Math.max(0, length - weeks.length)).fill(null),
	...weeks.slice(-length)
];

/**
 * The first week that a plugin's growth can start from, or null when it is too young or too small.
 * The first weeks after a plugin's arrival are often the rush of a launch.
 */
export function growthStart(weeks: Weeks, minBase = MIN_BASE.week): number | null {
	const first = weeks.findIndex((week) => week !== null);
	const start = weeks.findIndex(
		(week, i) => week !== null && week >= minBase && (first === 0 || i >= first + 2)
	);
	return start >= 0 && weeks.length - start >= MIN_GROWTH_STEPS ? start : null;
}

const known = (lines: Weeks[]) => lines.flat().filter((value): value is number => value !== null);

export interface Drawing {
	/** Index of the first week that is drawn */
	from: number;
	/** Ids of the plugins that keep the chart from starting earlier */
	startedBy?: string[];
	/** What each plugin has in each drawn week, in the units that `say` reads. By plugin id. */
	values: Map<string, Weeks>;
	/** Where a value stands on the vertical axis */
	scale: (value: number) => number;
	max: number;
	/** Positions on the vertical axis that get a line, and its label */
	lines: number[];
	label: (position: number) => string;
	say: (value: number) => string;
	unit: string;
	/** Ids of plugins that this view can't show */
	missing: string[];
	stacked: boolean;
}

/** A few of the round values between the lowest and the highest, evenly picked */
function pick(all: number[], low: number, high: number): number[] {
	const inside = all.filter((value) => value >= low * 0.999 && value <= high * 1.001);
	const step = Math.ceil(inside.length / 5);
	return inside.filter((_, i) => i % step === 0);
}

type Step = 'week' | 'day';

function drawDownloads(plugins: Compared[], length: number, step: Step): Drawing {
	const values = new Map(plugins.map(({ id, values }) => [id, lineUp(values, length)]));
	const all = known([...values.values()]);
	const peaks = [...values.values()].map((weeks) => Math.max(1, ...known([weeks])));
	const top = Math.max(1, ...peaks);
	const wide = peaks.length > 1 && top / Math.min(...peaks) > WIDE_RATIO;
	const shared = { from: 0, values, say: formatCount, missing: [], stacked: false };
	if (!wide) {
		const max = top * 1.08;
		return {
			...shared,
			scale: (value) => value,
			max,
			lines: valueTicks(max),
			label: formatCompact,
			unit: `${step === 'day' ? 'Daily' : 'Weekly'} downloads`
		};
	}
	// The lowest week sets the floor, in whole powers of ten
	const floor = Math.floor(Math.log10(Math.max(1, Math.min(...all))));
	// A week without downloads has no place on such a scale, so it gets a line of its own below 1
	const zero = all.includes(0) ? 1 : 0;
	const max = Math.max(1, Math.log10(top) - floor + zero) * 1.05;
	return {
		...shared,
		scale: (value) => (value < 1 ? 0 : Math.log10(value) - floor + zero),
		max,
		lines: Array.from({ length: Math.floor(max) + 1 }, (_, i) => i),
		label: (position) => (zero && position === 0 ? '0' : formatCompact(Math.round(10 ** (position + floor - zero)))),
		unit: `${step === 'day' ? 'Daily' : 'Weekly'} downloads, with each line ten times the one below`
	};
}

const timesText = (value: number) =>
	value === 1 ? 'Start' : value > 1 ? `${value}×` : `1/${Math.round(1 / value)}`;

function drawGrowth(plugins: Compared[], length: number, step: Step): Drawing {
	const lined = plugins.map(({ id, values }) => ({ id, weeks: lineUp(values, length) }));
	const starts = new Map(lined.map(({ id, weeks }) => [id, growthStart(weeks, MIN_BASE[step])]));
	const from = Math.max(0, ...[...starts.values()].map((start) => start ?? 0));
	const startedBy = from ? [...starts].flatMap(([id, start]) => (start === from ? [id] : [])) : [];
	const values = new Map<string, Weeks>();
	const missing: string[] = [];
	for (const { id, weeks } of lined) {
		const base = weeks[from];
		if (starts.get(id) === null || !base || base < MIN_BASE[step]) missing.push(id);
		else values.set(id, weeks.slice(from).map((week) => (week === null ? null : week / base)));
	}
	const all = known([...values.values()]).filter((value) => value > 0);
	const low = Math.max(1 / 16, Math.min(0.8, ...all) / 1.1);
	const high = Math.max(1.25, ...all) * 1.1;
	const scale = (value: number) => Math.max(0, Math.log2(Math.max(value, low)) - Math.log2(low));
	return {
		from,
		startedBy,
		values,
		scale,
		max: scale(high),
		lines: pick(GROWTH_LINES, low, high).map(scale),
		label: (position) => timesText(2 ** Math.round(position + Math.log2(low))),
		say: (value) => percentText(value - 1),
		unit: `Growth in ${step === 'day' ? 'daily' : 'weekly'} downloads since the first ${step} shown`,
		missing,
		stacked: false
	};
}

function drawRank(plugins: Compared[], length: number, step: Step): Drawing {
	const values = new Map(plugins.map(({ id, places }) => [id, lineUp(places, length)]));
	const all = known([...values.values()]);
	const best = all.length ? Math.min(...all) : 1;
	const worst = Math.max(best * 2, ...all);
	// Better places are higher, and each step multiplies: from 200th to 100th is as far as 2nd to 1st
	const bottom = Math.log10(worst * 1.15);
	const scale = (place: number) => bottom - Math.log10(place);
	return {
		from: 0,
		values,
		scale,
		max: scale(best / 1.15),
		lines: pick(RANK_LINES, best, worst).map(scale),
		label: (position) => {
			const place = Math.round(10 ** (bottom - position));
			return place < 1000 ? `#${place}` : `#${place / 1000}K`;
		},
		say: ordinal,
		unit: `Rank among all plugins by downloads each ${step}`,
		missing: [],
		stacked: false
	};
}

function drawShare(
	plugins: Compared[],
	length: number,
	step: Step,
	category: Category
): Drawing {
	const inside = plugins.filter(({ categories }) => categories.includes(category.id));
	const values = new Map(
		inside.map(({ id, values }) => [
			id,
			lineUp(values, length).map((week, i) =>
				week === null || !category.totals[i] ? null : week / category.totals[i]
			)
		])
	);
	const sums = Array.from({ length }, (_, i) =>
		[...values.values()].reduce((sum, weeks) => sum + (weeks[i] ?? 0), 0)
	);
	const max = Math.max(0.01, ...sums) * 1.08;
	return {
		from: 0,
		values,
		scale: (value) => value,
		max,
		lines: valueTicks(max * 100).map((percent) => percent / 100),
		label: (position) => `${Math.round(position * 100)}%`,
		say: (value) => (value < 0.0995 ? `${(value * 100).toFixed(1)}%` : `${Math.round(value * 100)}%`),
		unit: `Share of all downloads in ${category.name} each ${step}`,
		missing: plugins.filter(({ id }) => !values.has(id)).map(({ id }) => id),
		stacked: true
	};
}

export interface Category {
	id: string;
	name: string;
	/** Downloads of the whole category, as long as the chart */
	totals: number[];
}

export function draw(
	view: View,
	plugins: Compared[],
	length: number,
	category?: Category,
	step: Step = 'week'
): Drawing {
	if (view === 'growth') return drawGrowth(plugins, length, step);
	if (view === 'rank') return drawRank(plugins, length, step);
	if (view === 'share' && category) return drawShare(plugins, length, step, category);
	return drawDownloads(plugins, length, step);
}

/** The views that say something about this plugin */
export function viewsFor(own: Compared | undefined, length: number, category?: Category): View[] {
	if (!own) return ['downloads', 'rank'];
	const latest = own.values[own.values.length - 1];
	const share = latest && category ? latest / category.totals[length - 1] : 0;
	return VIEWS.filter(
		(view) =>
			(view !== 'growth' || growthStart(lineUp(own.values, length)) !== null) &&
			(view !== 'share' || share >= MIN_SHARE)
	);
}

/** Share of its category from which a plugin's page opens the comparison with that view */
const LARGE_SHARE = 0.05;

/** Shares are the clearest picture, but only when the plugin is a visible part of it */
export const firstView = (own: Compared | undefined, length: number, category?: Category): View =>
	viewsFor(own, length, category).includes('share') &&
	own!.values[own!.values.length - 1]! >= LARGE_SHARE * category!.totals[length - 1]
		? 'share'
		: 'downloads';

/** Below this fraction of the smallest leader, a plugin says more beside the ones most like it */
const NEAR_LEADERS = 1 / 20;

/** Whether the leaders are the better first comparison for a plugin */
export function startsWithLeaders(own: Compared | undefined, leaders: ComparedPlugin[]): boolean {
	const latest = own?.values[own.values.length - 1];
	const smallest = leaders[leaders.length - 1]?.week;
	return !!latest && !!smallest && latest >= smallest * NEAR_LEADERS;
}
