/**
 * What the homepage's explorer shows: the plugins that lead a category by downloads, by growth or
 * among the new ones, and all of its downloads together, over a chosen period.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import type { AllDownloads } from './all-downloads';
import type { DateTick } from './axis';
import { withKept, type DownloadPoint } from '../utils/plugin-history';
import { assignColors, MAX_LINES } from './colors';
import { countNotes, keptNotes } from './notes';
import {
	RANGE_DAYS,
	fullWeeks,
	isByWeek,
	lineDays,
	lineValues,
	runningValues,
	sumRange,
	toDate,
	toDay,
	type Comparison,
	type DownloadSeries
} from './series';
import type { Trends } from './trends';

export const VIEWS = ['downloads', 'growing', 'new', 'total'] as const;
export type View = (typeof VIEWS)[number];

export const EXPLORER_RANGES = ['month', 'quarter', 'year', 'all'] as const;
export type ExplorerRange = (typeof EXPLORER_RANGES)[number];
export type ExplorerPeriod = Exclude<ExplorerRange, 'all'>;

/** What the homepage opens with */
export const HOME_RANGE = 'quarter';
export const EXPLORER_LINES = 7;
export const ALL = 'all';

type Values = Array<number | null>;

interface Line {
	id: string;
	/** Index in LINE_COLORS */
	color: number;
}
export interface DownloadLine extends Line {
	/** Downloads in the period */
	value: number;
	compared: Comparison | null;
	/** Downloads in the week up to each point, for the period before and this one */
	weeks: Values;
	/** Points that hold a one-day jump, which would flatten every other line */
	cut?: number[];
	/** Added up since the period began */
	running: Values;
	note?: string;
}
export interface GrowingLine extends Line {
	/**
	 * Downloads in a typical week, the median, of the period before and of this one. For all time,
	 * of the plugin's first three months in our records and of the last three.
	 */
	before: number;
	now: number;
	/** Each week as a multiple of `before`. For all time, four weeks at a time: see `growthDays`. */
	weeks: Values;
}
export interface NewLine extends Line {
	/** Downloads since the first count. For all time, in the plugin's first three months. */
	value: number;
	/** On each day of the period. For all time, on each day since the plugin arrived. */
	running: Values;
}

export interface ExplorerPeriodData {
	downloads: DownloadLine[];
	/** Why these totals are higher than Obsidian's own, for all time */
	kept?: string;
	growing: {
		/** Downloads a week that a plugin needed in the period before */
		floor: number;
		lines: GrowingLine[];
		/**
		 * All plugins of the category together, on the same scale. Missing for all time, when they
		 * mostly grew because there are more of them.
		 */
		together?: Values;
	};
	/** `compared` is for all time: `count` without the plugins whose start was a jump in the counts */
	new: { count: number; compared?: number; lines: NewLine[] };
	/** Every plugin added up, with the ones that have left Obsidian's list */
	total: AllDownloads;
}

/** page-data/explorer/<category>.json, and `all` for every plugin */
export interface ExplorerData {
	id: string;
	/** The first day in our records, of any plugin */
	began: string;
	end: string;
	plugins: Record<string, { name: string; description: string; since: string }>;
	/** The homepage holds only the period it opens with */
	periods: Partial<Record<ExplorerRange, ExplorerPeriodData>>;
}

/** A category in the list beside the chart */
export interface ExplorerCategory {
	id: string;
	name: string;
	pluginCount: number;
	/** `total` also has the plugins that have left Obsidian's list */
	periods: Record<ExplorerRange, { downloads: number; change: number | null; added: number; total: number }>;
}

export interface ExplorerPlugin {
	id: string;
	name: string;
	description: string;
	/** Recorded totals in date order */
	points: DownloadPoint[];
	series: DownloadSeries;
}

/** The days that `weeks` and `running` stand for, newest last */
export function explorerDays(range: ExplorerRange, end: string, length: number): string[] {
	const step = isByWeek(range) ? 7 : 1;
	return Array.from({ length }, (_, i) => toDate(toDay(end) - step * (length - 1 - i)));
}

/** Weeks in each point of the growth over all time. Single weeks jump with every new version. */
const GROWTH_WEEKS = 4;

/** The last day of each point in the lines of "Fastest growing" */
export function growthDays(range: ExplorerRange, end: string, length: number): string[] {
	if (range !== 'all') return explorerDays(range, end, length);
	return Array.from({ length }, (_, i) => toDate(toDay(end) - 7 * GROWTH_WEEKS * (length - 1 - i)));
}

/** How long a plugin's start is, for comparing the starts of all plugins */
export const START_DAYS = RANGE_DAYS.quarter;
/** The largest part of a start that one day may hold */
const MOST_ON_ONE_DAY = 0.25;
/** Fewer downloads in a day are never a jump, or a plugin with three downloads would have one */
const LEAST_JUMP = 1000;
const START_WEEKS = START_DAYS / 7;
export const startDay = (day: number) => `${day} ${day === 1 ? 'day' : 'days'} after arriving`;
/** Days since each plugin arrived, written as dates because the date axes take those */
export const START_TICKS: DateTick[] = [
	{ date: toDate(0), label: 'Arrival' },
	{ date: toDate(30), label: '1 month' },
	{ date: toDate(61), label: '2 months' },
	{ date: toDate(START_DAYS), label: '3 months' }
];
export const START_SPAN = {
	from: toDate(0),
	to: toDate(START_DAYS),
	ticks: START_TICKS,
	name: (date: string) => startDay(toDay(date))
};

const pointCount = (range: ExplorerPeriod) => lineDays(range, '2026-01-01', 0).length;

/** Downloads in the seven days up to each point */
function weekValues(
	series: Pick<DownloadSeries, 'daily' | 'weekly' | 'uncounted' | 'unknown'>,
	range: ExplorerRange,
	length: number
): Values {
	const values = lineValues(series, range, length);
	return isByWeek(range) ? values : values.map((value) => value && value * 7);
}

const round = (values: Values, digits = 0): Values =>
	values.map((value) => (value === null ? null : +value.toFixed(digits)));

/** Downloads a week that make a rise worth showing. Smaller plugins double by chance. */
const FLOOR_ALL = 500;
const FLOORS = [100, 50, 25];
/** Below this, a small category tries the next lower floor */
const ENOUGH_LINES = 3;
const MIN_GROWTH = 1.05;

function median(values: Values): number | null {
	const known = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
	if (!known.length) return null;
	const middle = (known.length - 1) / 2;
	return (known[Math.floor(middle)] + known[Math.ceil(middle)]) / 2;
}

/**
 * The rise of a plugin, or null unless it lasted: a typical week and the newest one both have to be
 * above a typical week of the period before. The median is what counts, because a mean lets one
 * short spike, or a jump that is a correction by Obsidian, lead the list.
 */
export function growthOf(
	series: DownloadSeries,
	range: ExplorerPeriod
): Omit<GrowingLine, keyof Line> | null {
	// Without it, the plugin was not there for the whole period before
	if (!series.compared[range]?.previous) return null;
	const length = pointCount(range);
	const values = weekValues(series, range, 2 * length);
	const weeks = values.slice(length);
	const before = median(values.slice(0, length));
	const now = median(weeks);
	const newest = weeks.findLast((value) => value !== null);
	if (!before || !now || !newest || Math.min(now, newest) < before * MIN_GROWTH) return null;
	return {
		before: Math.round(before),
		now: Math.round(now),
		weeks: round(weeks.map((value) => (value === null ? null : value / before)), 2)
	};
}

/**
 * How much more a plugin is downloaded now than in its first three months in our records, by the
 * same rule as `growthOf`: the rise has to be there still. Weeks with a one-day jump that looks like
 * a correction are left out.
 */
export function growthSinceStart(series: DownloadSeries): Omit<GrowingLine, keyof Line> | null {
	const jumps = series.steps.filter(({ change }) => change > 0).map(({ date }) => toDay(date));
	const end = toDay(series.end);
	const full = fullWeeks(series);
	const all = full.map((value, i) => {
		const day = end - 7 * (full.length - 1 - i);
		return jumps.some((jump) => jump <= day && jump > day - 7) ? null : value;
	});
	const weeks = all.slice(all.findIndex((value) => value !== null));
	if (weeks.length < 2 * START_WEEKS) return null;
	const first = weeks.slice(0, START_WEEKS);
	// Our early records have holes, and a few weeks say too little about a start
	if (first.filter((value) => value !== null).length * 2 < START_WEEKS) return null;
	const before = median(first);
	const now = median(weeks.slice(-START_WEEKS));
	const newest = weeks.findLast((value) => value !== null);
	if (!before || !now || !newest || Math.min(now, newest) < before * MIN_GROWTH) return null;
	const points: Values = [];
	for (let to = weeks.length; to > 0; to -= GROWTH_WEEKS) {
		const known = weeks.slice(Math.max(0, to - GROWTH_WEEKS), to).filter((value) => value !== null);
		points.unshift(
			known.length ? known.reduce<number>((sum, value) => sum + value!, 0) / known.length / before : null
		);
	}
	return { before: Math.round(before), now: Math.round(now), weeks: round(points, 2) };
}

function growingSinceStart(plugins: ExplorerPlugin[]): ExplorerPeriodData['growing'] {
	const { floor, lines } = fastest(
		plugins.map(({ id, series }) => ({ id, growth: growthSinceStart(series) })),
		// Obsidian was small when the oldest plugins began, so no more is asked of them here
		FLOORS
	);
	const length = Math.max(0, ...lines.map(({ weeks }) => weeks.length));
	return {
		floor,
		lines: lines.map((line) => ({
			...line,
			weeks: [...new Array(length - line.weeks.length).fill(null), ...line.weeks]
		}))
	};
}

/** The largest rises among the plugins that had enough downloads before */
function fastest(
	plugins: Array<{ id: string; growth: Omit<GrowingLine, keyof Line> | null }>,
	floors: number[]
): { floor: number; lines: GrowingLine[] } {
	const rises = plugins
		.flatMap(({ id, growth }) => (growth ? [{ id, color: 0, ...growth }] : []))
		.sort((a, b) => b.now / b.before - a.now / a.before);
	const from = (floor: number) => rises.filter(({ before }) => before >= floor);
	const floor = floors.find((floor) => from(floor).length >= ENOUGH_LINES) ?? floors[floors.length - 1];
	return { floor, lines: from(floor).slice(0, EXPLORER_LINES) };
}

function growing(
	plugins: ExplorerPlugin[],
	all: Trends['all'],
	range: ExplorerPeriod,
	isAll: boolean
): ExplorerPeriodData['growing'] {
	const { floor, lines } = fastest(
		plugins.map(({ id, series }) => ({ id, growth: growthOf(series, range) })),
		isAll ? [FLOOR_ALL] : FLOORS
	);

	const length = pointCount(range);
	const values = weekValues(all, range, 2 * length);
	const usual = median(values.slice(0, length));
	return {
		floor,
		lines,
		together: round(
			values.slice(length).map((value) => (value === null || !usual ? null : value / usual)),
			2
		)
	};
}

function newest(plugins: ExplorerPlugin[], range: ExplorerPeriod, end: string) {
	const from = toDate(toDay(end) - RANGE_DAYS[range]);
	const days = explorerDays(range, end, pointCount(range));
	const arrived = plugins
		.filter(({ series }) => series.start > from)
		.map(({ id, points }) => ({ id, points, value: withKept(points[points.length - 1]) - withKept(points[0]) }))
		.sort((a, b) => b.value - a.value);
	return {
		count: arrived.length,
		lines: arrived.slice(0, EXPLORER_LINES).map(({ id, points, value }) => ({
			id,
			color: 0,
			value,
			running: days.map((day) => {
				const last = points.findLast(({ date }) => date <= day);
				return last ? Math.max(0, withKept(last) - withKept(points[0])) : null;
			})
		}))
	};
}

/**
 * Over all time every plugin was new once, and the most downloaded of them are simply the most
 * downloaded plugins. So this compares how they started: downloads in the first three months, with
 * each line beginning on the day its plugin arrived. A younger plugin's line is shorter. A start that
 * comes largely from a single day is left out, because that is a jump in the counts, not a start.
 */
export function biggestStarts(plugins: ExplorerPlugin[], began: string, end: string): ExplorerPeriodData['new'] {
	const started = plugins
		// Those that were there on the first day had arrived earlier
		.filter(({ series }) => series.start > began)
		.map(({ id, points }) => {
			const first = toDay(points[0].date);
			const until = Math.min(START_DAYS, toDay(end) - first);
			const running: Values = [];
			let busiest = 0;
			for (let day = 0, p = 0; day <= until; day++) {
				while (p + 1 < points.length && toDay(points[p + 1].date) <= first + day) {
					p++;
					// A count after missing days covers all of them
					const days = toDay(points[p].date) - toDay(points[p - 1].date);
					busiest = Math.max(busiest, (withKept(points[p]) - withKept(points[p - 1])) / days);
				}
				running.push(Math.max(0, withKept(points[p]) - withKept(points[0])));
			}
			return { id, color: 0, value: running[until]!, running, busiest };
		})
		.filter(({ value, busiest }) => busiest < LEAST_JUMP || busiest <= MOST_ON_ONE_DAY * value)
		.sort((a, b) => b.value - a.value);
	return {
		count: plugins.filter(({ series }) => series.start > began).length,
		compared: started.length,
		lines: started
			.filter(({ value }) => value > 0)
			.slice(0, EXPLORER_LINES)
			.map(({ id, color, value, running }) => ({
				id,
				color,
				value,
				running: [...running, ...new Array(START_DAYS + 1 - running.length).fill(null)]
			}))
	};
}

/** A leader this many times above the next line would press all the others flat */
const OFF_SCALE = 3;

/**
 * When one line towers over the rest, the scale fits the rest and that line leaves the chart at the
 * top, at the point `at`. The caller says there how far it goes.
 */
export function offScale<T extends { values: Values }>(lines: T[]): { line: T; top: number; at: number; reaches: number } | null {
	const [first, second] = lines
		.map((line) => ({ line, reaches: Math.max(0, ...line.values.map((value) => value ?? 0)) }))
		.sort((a, b) => b.reaches - a.reaches);
	if (!second?.reaches || first.reaches < OFF_SCALE * second.reaches) return null;
	const top = second.reaches * 1.05;
	return { ...first, top, at: first.line.values.findIndex((value) => value !== null && value > top) };
}

function mostDownloaded(plugins: ExplorerPlugin[], range: ExplorerRange, end: string): DownloadLine[] {
	const leaders = plugins
		.map((plugin) => ({ ...plugin, sum: sumRange(plugin.series, range) }))
		.filter(({ sum }) => sum.value)
		.sort((a, b) => b.sum.value! - a.sum.value!)
		.slice(0, EXPLORER_LINES);
	const length =
		range === 'all'
			? Math.max(1, ...leaders.map(({ series }) => series.weekly.length))
			: pointCount(range);
	const count = range === 'all' ? length : 2 * length;
	const days = explorerDays(range, end, count);
	return leaders.map(({ id, name, series, sum }) => {
		const jumps = series.steps.filter(({ change }) => change > 0).map(({ date }) => toDay(date));
		const cut = days.flatMap((day, i) =>
			jumps.some((jump) => jump <= toDay(day) && jump > toDay(day) - 7) ? [i] : []
		);
		const from = toDate(toDay(days[0]) - 6);
		const points = isByWeek(range) ? ('week' as const) : ('average' as const);
		return {
			id,
			color: 0,
			value: sum.value!,
			compared: sum.compared,
			weeks: round(weekValues(series, range, count)),
			cut: cut.length ? cut : undefined,
			running: runningValues(series, range, length),
			// A total that only adds up hides nothing
			note: range === 'all' ? undefined : countNotes(name, series, from, end, points)[0]
		};
	});
}

/** Every list that is on the chart at once */
const listsOf = ({ downloads, growing, new: arrived }: ExplorerPeriodData): Line[][] => [
	downloads,
	growing.lines,
	arrived.lines
];

/** A plugin keeps its color between views and periods, unless another one on the same chart has it */
function color(periods: ExplorerPeriodData[]) {
	const lists = periods.flatMap(listsOf);
	const colors = assignColors(lists.map((lines) => lines.map(({ id }) => id)));
	for (const lines of lists) {
		const taken = new Set<number>();
		for (const line of lines) {
			let color = colors.get(line.id)!;
			for (let i = 0; taken.has(color) && i < MAX_LINES; i++) color = i;
			taken.add(color);
			line.color = color;
		}
	}
}

export function buildExplorer(
	id: string,
	plugins: ExplorerPlugin[],
	all: Trends['all'],
	end: string,
	began: string,
	totalOf: (range: ExplorerRange) => AllDownloads
): ExplorerData & { periods: Record<ExplorerRange, ExplorerPeriodData> } {
	const periodOf = (range: ExplorerPeriod): ExplorerPeriodData => ({
		downloads: mostDownloaded(plugins, range, end),
		growing: growing(plugins, all, range, id === ALL),
		new: newest(plugins, range, end),
		total: totalOf(range)
	});
	const ever = mostDownloaded(plugins, 'all', end);
	const totals = ever.map(({ id }) => plugins.find((plugin) => plugin.id === id)!);
	const periods = {
		month: periodOf('month'),
		quarter: periodOf('quarter'),
		year: periodOf('year'),
		all: {
			downloads: ever,
			kept: keptNotes(totals) ?? undefined,
			growing: growingSinceStart(plugins),
			new: biggestStarts(plugins, began, end),
			total: totalOf('all')
		}
	};
	const { month, quarter, year, all: allTime } = periods;
	// The page opens with three months, so that period gets the clearest colors
	color([quarter, month, year, allTime]);
	const shown = new Set(Object.values(periods).flatMap(listsOf).flat().map(({ id }) => id));
	return {
		id,
		began,
		end,
		plugins: Object.fromEntries(
			plugins
				.filter(({ id }) => shown.has(id))
				.map(({ id, name, description, series }) => [
					id,
					{ name, description, since: series.start }
				])
		),
		periods
	};
}

/** The homepage's copy, with only what it shows before someone chooses something */
export function openingOf(data: ExplorerData, range: ExplorerRange): ExplorerData {
	const period = data.periods[range]!;
	const shown = new Set(listsOf(period).flat().map(({ id }) => id));
	return {
		...data,
		plugins: Object.fromEntries(Object.entries(data.plugins).filter(([id]) => shown.has(id))),
		periods: { [range]: period }
	};
}
