/**
 * What the homepage's explorer shows: the plugins that lead a category by downloads, by growth or
 * among the new ones, over a chosen period.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { withKept, type DownloadPoint } from '../utils/plugin-history';
import { assignColors, MAX_LINES } from './colors';
import { countNotes, keptNotes } from './notes';
import {
	RANGE_DAYS,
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

export const VIEWS = ['downloads', 'growing', 'new'] as const;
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
	/** Downloads in a typical week, the median, of the period before and of this one */
	before: number;
	now: number;
	/** Each week as a multiple of `before` */
	weeks: Values;
}
export interface NewLine extends Line {
	/** Downloads since the first count */
	value: number;
	running: Values;
}

export interface ExplorerPeriodData {
	downloads: DownloadLine[];
	/** Why these totals are higher than Obsidian's own, for all time */
	kept?: string;
	/** Missing for all time, which has no period before it */
	growing?: {
		/** Downloads a week that a plugin needed in the period before */
		floor: number;
		lines: GrowingLine[];
		/** All plugins of the category together, on the same scale */
		together: Values;
	};
	new?: { count: number; lines: NewLine[] };
}

/** page-data/explorer/<category>.json, and `all` for every plugin */
export interface ExplorerData {
	id: string;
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
	periods: Record<ExplorerRange, { downloads: number; change: number | null; added: number }>;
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

function growing(
	plugins: ExplorerPlugin[],
	all: Trends['all'],
	range: ExplorerPeriod,
	isAll: boolean
): NonNullable<ExplorerPeriodData['growing']> {
	const rises = plugins
		.flatMap(({ id, series }) => {
			const growth = growthOf(series, range);
			return growth ? [{ id, color: 0, ...growth }] : [];
		})
		.sort((a, b) => b.now / b.before - a.now / a.before);
	const floors = isAll ? [FLOOR_ALL] : FLOORS;
	const from = (floor: number) => rises.filter(({ before }) => before >= floor);
	const floor = floors.find((floor) => from(floor).length >= ENOUGH_LINES) ?? floors[floors.length - 1];

	const length = pointCount(range);
	const values = weekValues(all, range, 2 * length);
	const usual = median(values.slice(0, length));
	return {
		floor,
		lines: from(floor).slice(0, EXPLORER_LINES),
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
	growing?.lines ?? [],
	arrived?.lines ?? []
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
	end: string
): ExplorerData & { periods: Record<ExplorerRange, ExplorerPeriodData> } {
	const periodOf = (range: ExplorerPeriod): ExplorerPeriodData => ({
		downloads: mostDownloaded(plugins, range, end),
		growing: growing(plugins, all, range, id === ALL),
		new: newest(plugins, range, end)
	});
	const ever = mostDownloaded(plugins, 'all', end);
	const totals = ever.map(({ id }) => plugins.find((plugin) => plugin.id === id)!);
	const periods = {
		month: periodOf('month'),
		quarter: periodOf('quarter'),
		year: periodOf('year'),
		all: { downloads: ever, kept: keptNotes(totals) ?? undefined }
	};
	const { month, quarter, year, all: allTime } = periods;
	// The page opens with three months, so that period gets the clearest colors
	color([quarter, month, year, allTime]);
	const shown = new Set(Object.values(periods).flatMap(listsOf).flat().map(({ id }) => id));
	return {
		id,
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
