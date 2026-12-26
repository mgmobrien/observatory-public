/**
 * The data behind the chart that plays back which plugins were ahead, step by step. A step is a
 * week for running totals. Downloads per step cover longer steps, because plugins change places
 * too often in single weeks to follow. The last step ends on the newest recorded day.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { LINE_COLORS } from './colors';
import { shortDate } from './axis';
import { fullWeeks, runningValues, toDate, toDay, type DownloadSeries } from './series';
import type { TrendPlugin } from './trends';

/** Bars on the chart at any time */
export const REPLAY_BARS = 8;

export const REPLAY_RANGES = ['half', 'year', 'all'] as const;
export type ReplayRange = (typeof REPLAY_RANGES)[number];
export const REPLAY_RANGE_LABELS: Record<ReplayRange, string> = {
	half: '6 months',
	year: 'Year',
	all: 'All time'
};
/** Null for as many weeks as there are */
const RANGE_WEEKS: Record<ReplayRange, number | null> = {
	half: 26,
	year: 52,
	all: null
};
const STEP_WEEKS: Record<ReplayMeasure, Record<ReplayRange, number>> = {
	period: { half: 4, year: 4, all: 13 },
	running: { half: 1, year: 1, all: 4 }
};
export const stepWeeks = (measure: ReplayMeasure, range: ReplayRange) => STEP_WEEKS[measure][range];

const RESTING_WEIGHT = 500;

/** Downloads in each step, or added up from the start of the range */
export type ReplayMeasure = 'period' | 'running';

export interface ReplayPlugin {
	id: string;
	name: string;
	/** Index in LINE_COLORS */
	color: number;
	/** Downloads in each week, newest last. Shorter for a plugin that came later. */
	weeks: Array<number | null>;
	/** The recorded total at the end of each of those weeks */
	totals: number[];
}

export interface Replay {
	end: string;
	/** Every plugin that is among the first eight in some week of some range */
	plugins: ReplayPlugin[];
}

export interface Bar {
	id: string;
	value: number;
}

export interface Lead {
	id: string;
	/** Steps in which the plugin was first */
	steps: number;
}

export interface Playback {
	/** The first eight in each step, first one first */
	frames: Bar[][];
	/** What each plugin has in each step, also while it is not among the first eight */
	values: Map<string, number[]>;
	/** The plugins that were first at some point, longest first */
	leads: Lead[];
	/** The last time another plugin took over the first place */
	overtaking: { index: number; by: string; from: string } | null;
}

/** What the page shows before the whole replay is loaded */
export interface ReplayOpening {
	end: string;
	bars: Array<Bar & Pick<ReplayPlugin, 'name' | 'color'>>;
	finding: string;
}

/** The calmest view, in which first place changes hands only a few times */
export const OPENING: { measure: ReplayMeasure; range: ReplayRange } = {
	measure: 'running',
	range: 'all'
};

type Counts = Pick<ReplayPlugin, 'id' | 'weeks' | 'totals'>;

const longest = (plugins: Counts[]) => Math.max(0, ...plugins.map(({ weeks }) => weeks.length));

/** One value for each of the last `length` weeks. A week without a count keeps the last known value. */
function valuesOf(
	{ weeks, totals }: Counts,
	measure: ReplayMeasure,
	range: ReplayRange,
	length: number
): number[] {
	const offset = weeks.length - length;
	let known = 0;
	let sum = 0;
	return Array.from({ length }, (_, i) => {
		const at = offset + i;
		if (at < 0) return 0;
		if (measure === 'period') return (known = weeks[at] ?? known);
		if (range === 'all') return totals[at];
		// The total also holds what came in during a long gap. It can fall when Obsidian lowers it.
		const added = at > 0 ? totals[at] - totals[at - 1] : 0;
		return (sum += Math.max(weeks[at] ?? 0, added));
	});
}

export function playback(plugins: Counts[], measure: ReplayMeasure, range: ReplayRange): Playback {
	const available = longest(plugins);
	const size = stepWeeks(measure, range);
	const length = Math.floor(Math.min(RANGE_WEEKS[range] ?? available, available) / size);
	const values = new Map(
		plugins.map((plugin) => {
			const weekly = valuesOf(plugin, measure, range, length * size);
			const steps = Array.from({ length }, (_, i) => {
				const weeks = weekly.slice(i * size, (i + 1) * size);
				return measure === 'running' ? weeks[size - 1] : weeks.reduce((sum, week) => sum + week, 0);
			});
			return [plugin.id, steps];
		})
	);
	const frames = Array.from({ length }, (_, i) =>
		[...values]
			.flatMap(([id, each]) => (each[i] > 0 ? [{ id, value: each[i] }] : []))
			.sort((a, b) => b.value - a.value)
			.slice(0, REPLAY_BARS)
	);
	const ahead = new Map<string, number>();
	let overtaking: Playback['overtaking'] = null;
	let before: string | undefined;
	frames.forEach(([first], index) => {
		if (!first) return;
		ahead.set(first.id, (ahead.get(first.id) ?? 0) + 1);
		if (before && before !== first.id) overtaking = { index, by: first.id, from: before };
		before = first.id;
	});
	const leads = [...ahead].map(([id, steps]) => ({ id, steps })).sort((a, b) => b.steps - a.steps);
	return { frames, values, leads, overtaking };
}

/** Gives plugins that are often on the chart together different colors. There are more plugins than colors. */
function pickColors(frames: Bar[][]): Map<string, number> {
	const together = new Map<string, Map<string, number>>();
	const shown = new Map<string, number>();
	for (const bars of frames) {
		for (const { id } of bars) {
			shown.set(id, (shown.get(id) ?? 0) + 1);
			const others = together.get(id) ?? new Map<string, number>();
			for (const other of bars) if (other.id !== id) others.set(other.id, (others.get(other.id) ?? 0) + 1);
			together.set(id, others);
		}
	}
	const colors = new Map<string, number>();
	for (const [id] of [...shown].sort((a, b) => b[1] - a[1])) {
		const clashes = LINE_COLORS.map(() => 0);
		for (const [other, weeks] of together.get(id)!) {
			const color = colors.get(other);
			if (color !== undefined) clashes[color] += weeks;
		}
		colors.set(id, clashes.indexOf(Math.min(...clashes)));
	}
	return colors;
}

/** A total that Obsidian corrected upwards says nothing about the downloads of that week */
function withoutJumps(series: DownloadSeries): Array<number | null> {
	const weeks = [...fullWeeks(series)];
	for (const { date, change } of series.steps) {
		if (change <= 0) continue;
		const i = weeks.length - 1 - Math.floor((toDay(series.end) - toDay(date)) / 7);
		if (weeks[i]) weeks[i] = Math.max(0, weeks[i]! - change);
	}
	return weeks;
}

/** Every candidate's series has to end on `end`. */
export function buildReplay(candidates: TrendPlugin[], end: string): Replay {
	const counts = candidates.map(({ id, name, series }) => ({
		id,
		name,
		weeks: withoutJumps(series),
		totals: runningValues(series, 'all', series.weekly.length).map((total) => total ?? 0)
	}));
	const films = (['period', 'running'] as const).flatMap((measure) =>
		REPLAY_RANGES.map((range) => playback(counts, measure, range).frames)
	);
	// The newest week stays on the page until someone presses play, so it counts for many
	const resting = films.flatMap((frames) => new Array<Bar[]>(RESTING_WEIGHT).fill(frames.at(-1) ?? []));
	const colors = pickColors([...films.flat(), ...resting]);
	return {
		end,
		plugins: counts.flatMap((plugin) => {
			const color = colors.get(plugin.id);
			return color === undefined ? [] : [{ ...plugin, color }];
		})
	};
}

/** The day on which a step of a range ends */
export const stepEnd = (end: string, measure: ReplayMeasure, range: ReplayRange, stepsBefore: number) =>
	toDate(toDay(end) - 7 * stepWeeks(measure, range) * stepsBefore);

/** The step that holds a day, or the first or last one */
export const stepAt = (day: string, end: string, measure: ReplayMeasure, range: ReplayRange, steps: number): number => {
	const before = Math.floor((toDay(end) - toDay(day)) / (7 * stepWeeks(measure, range)));
	return Number.isNaN(before) ? steps - 1 : Math.min(steps - 1, Math.max(0, steps - 1 - before));
};

const PERIODS: Record<ReplayRange, string> = {
	half: 'in the last 6 months',
	year: 'in the last 12 months',
	all: 'since counting began'
};

/** Says in a sentence or two who was ahead */
export function describeReplay(
	{ end, plugins }: Replay,
	{ frames, leads, overtaking }: Playback,
	measure: ReplayMeasure,
	range: ReplayRange
): string {
	if (!leads.length) return '';
	const nameOf = (id: string) => plugins.find((plugin) => plugin.id === id)?.name ?? id;
	if (measure === 'running') {
		if (!overtaking) return `${nameOf(leads[0].id)} had the most total downloads from start to finish ${PERIODS[range]}.`;
		const { index, by, from } = overtaking;
		const date = shortDate(stepEnd(end, measure, range, frames.length - 1 - index));
		return `${nameOf(by)} moved past ${nameOf(from)} into first place by ${date}${index < frames.length - 1 ? ', and has stayed there' : ''}.`;
	}
	const unit = range === 'all' ? 'three-month period' : 'four-week period';
	const total = leads.reduce((sum, { steps }) => sum + steps, 0);
	const most = leads.filter(({ steps }) => steps === leads[0].steps);
	const others = (count: number) => (count === 1 ? '1 other plugin' : `${count} other plugins`);
	if (leads.length === 1) return `${nameOf(leads[0].id)} led in every ${unit} ${PERIODS[range]}.`;
	if (most.length > 1) {
		const names = most.map(({ id }) => nameOf(id));
		const rest = leads.length - most.length;
		return (
			`${names.slice(0, -1).join(', ')} and ${names.at(-1)} each had the most downloads in ` +
			`${most[0].steps} of these ${total} ${unit}s${rest ? `, and ${others(rest)} led the rest` : ''}.`
		);
	}
	const [first, second] = leads;
	const start = `${nameOf(first.id)} had the most downloads in ${first.steps} of these ${total} ${unit}s`;
	return leads.length === 2
		? `${start}, and ${nameOf(second.id)} in the other ${second.steps === 1 ? 'one' : second.steps}.`
		: `${start}, and ${others(leads.length - 1)} led the rest.`;
}

export function openReplay(replay: Replay): ReplayOpening {
	const byId = new Map(replay.plugins.map((plugin) => [plugin.id, plugin]));
	const { measure, range } = OPENING;
	const film = playback(replay.plugins, measure, range);
	return {
		end: replay.end,
		bars: (film.frames.at(-1) ?? []).map((bar) => {
			const { name, color } = byId.get(bar.id)!;
			return { ...bar, name, color };
		}),
		finding: describeReplay(replay, film, measure, range)
	};
}
