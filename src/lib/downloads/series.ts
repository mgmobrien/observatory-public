/**
 * Turns a plugin's recorded totals into what the charts draw: downloads per day and per week.
 *
 * - Weeks are counted back from the last recorded day, so the newest one always has seven days.
 * - A missing day is unknown, not zero. A short gap is filled evenly and marked as an estimate.
 *   A long gap stays empty.
 * - A busy plugin whose total didn't move had no new count that day. If the next count caught up,
 *   both days share it. If the count caught up within a week, on one day that stands out, what is
 *   too much there goes to the missed day. If it never did, the day is unknown.
 * - When Obsidian stops counting a version, the downloads it had stay in the running total.
 * - When Obsidian lowers a total in any other way, that day's downloads are unknown.
 * - A week that missed up to three days is drawn as if they had been like its other days.
 * - A change on the period before leaves out every day that wasn't counted in both periods.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { withKept, type DownloadPoint } from '../utils/plugin-history';

export const RANGES = ['week', 'month', 'quarter', 'half', 'year', 'all'] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
	week: 'Week',
	month: 'Month',
	quarter: '3 months',
	half: '6 months',
	year: 'Year',
	all: 'All time'
};
/** For the buttons on a phone, so that all of them fit on one line */
export const RANGE_SHORT_LABELS: Record<Range, string> = {
	...RANGE_LABELS,
	quarter: '3 mo',
	half: '6 mo',
	all: 'All'
};
/** After "the last" and before "before" */
export const RANGE_LENGTHS = {
	week: '7 days',
	month: '30 days',
	quarter: '3 months',
	half: '6 months',
	year: '12 months'
};

/**
 * Automated requests for old versions of most plugins, which raised the counts and then stopped. They
 * are part of every change between periods that touch these days.
 */
export const AUTOMATED_REQUESTS = { from: '2026-07-01', to: '2026-11-07' };

export interface PeriodWords {
	during: string;
	before: string;
}

/** The period and the one before it, as a tip names them after a number of downloads */
export const periodWords = (period: Period): PeriodWords =>
	period === 'week'
		? { during: 'this week', before: 'the week before' }
		: { during: `in ${RANGE_LENGTHS[period]}`, before: `the ${RANGE_LENGTHS[period]} before` };

/** Days, except that three months and longer are whole weeks */
export const RANGE_DAYS = { week: 7, month: 30, quarter: 91, half: 182, year: 364 };
/** Ranges whose charts draw a value a week. `daily` is too short for them. */
export const isByWeek = (range: Range) => range === 'half' || range === 'year' || range === 'all';

/** Periods that can be compared with the one before */
export type Period = Exclude<Range, 'all'>;
export const PERIODS: Period[] = ['week', 'month', 'quarter', 'half', 'year'];

/** Enough for a seven-day average on each day of two quarters */
const DAILY_LENGTH = 2 * RANGE_DAYS.quarter + 6;
const LONGEST_FILLED_GAP = 7;
/** A week with more days missing than this says too little to estimate the rest from */
const MOST_UNCOUNTED = 3;

export interface TotalStep {
	date: string;
	/** Negative when Obsidian lowered the total */
	change: number;
}

/** A stretch without counts that is too long to fill in */
export interface CountGap {
	/** First and last day without known downloads */
	from: string;
	to: string;
	/** Downloads over the whole stretch */
	change: number;
}

/**
 * A period against the one just before it. Each day is paired with the same day one period
 * earlier, and a pair is left out unless both days were counted, so that a missed day never looks
 * like a fall. One-day jumps that look like corrections are left out too.
 */
export interface Comparison {
	/** Downloads in this period and in the one before, on the days that are compared */
	value: number;
	previous: number;
	/** Days in the period that are left out */
	skipped: number;
}

export interface DownloadSeries {
	/** First day with a recorded total */
	start: string;
	/** Last day with a recorded total, or the later day passed to `buildSeries` */
	end: string;
	/** Last recorded total */
	total: number;
	/** Downloads of versions that Obsidian no longer counts, which `total` leaves out */
	kept: number;
	/** Days on which versions left the counts, or came back when `change` is negative */
	left: TotalStep[];
	/** Newest last. The first entry is `start` plus one day, or later in a long history. */
	daily: Array<number | null>;
	/** Indexes in `daily` of days that were filled in */
	estimated: number[];
	/** Indexes in `daily` of days with no new count, which hold 0 so that sums match the totals */
	unknown: number[];
	/** Newest last. The oldest week can be shorter than seven days. */
	weekly: Array<number | null>;
	/** [index in `weekly`, days without a count] for full weeks that missed one to three days */
	uncounted: Array<[number, number]>;
	/** Days when the total moved in a way that daily downloads don't explain */
	steps: TotalStep[];
	gaps: CountGap[];
	/** null when the record is too short, or when less than half of the days can be compared */
	compared: Record<Period, Comparison | null>;
}

const DAY = 24 * 60 * 60 * 1000;
export const toDay = (date: string) => Date.parse(date) / DAY;
export const toDate = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

const median = (values: number[]) =>
	values.length ? [...values].sort((a, b) => a - b)[values.length >> 1] : 0;

/**
 * Finds one-day jumps that dwarf the four weeks on both sides, such as a total being restored.
 * The newest days are never judged, because a real surge looks the same until later days arrive.
 */
function findJumps(growth: Array<number | null>): number[] {
	const jumps: number[] = [];
	growth.forEach((value, i) => {
		if (value === null || value < 1000 || i > growth.length - 4) return;
		const nearby = [...growth.slice(Math.max(0, i - 28), i), ...growth.slice(i + 1, i + 29)].filter(
			(v): v is number => v !== null
		);
		if (nearby.length < 14) return;
		if (value > 20 * Math.max(1, median(nearby)) && value > 4 * Math.max(...nearby)) jumps.push(i);
	});
	return jumps;
}

/** Below this many downloads a day, a day without any can be real */
const BUSY = 30;

/** How many days after a missed day the count was still seen to catch up */
const LATEST_CATCH_UP = 7;

/**
 * The later day that holds the downloads of `missed` days before `next`, and what it has too much.
 * Obsidian sometimes counts normally again before it adds what it missed, for many plugins on the
 * same day. A release also raises a day, but the days after it stay high. On the newest day those
 * aren't known yet, so a release right after a missed day can look like a catch-up until the next one.
 */
function findCatchUp(growth: Array<number | null>, next: number, missed: number): { day: number; extra: number } | null {
	const known = (from: number, to: number) =>
		growth.slice(Math.max(0, from), to).filter((v): v is number => !!v);
	for (let day = next + 1; day < Math.min(growth.length, next + LATEST_CATCH_UP); day++) {
		const value = growth[day] ?? 0;
		// This day belongs to the missed day just before it
		if (growth[day - 1] === 0) continue;
		const usual = median([...known(day - 7, day), ...known(day + 1, day + 8)]);
		const extra = value - usual;
		if (extra < 0.6 * missed * usual || extra > 1.6 * missed * usual) continue;
		if ([growth[day - 1], growth[day + 1]].some((beside) => (beside ?? 0) > 1.5 * usual)) continue;
		return { day, extra };
	}
	return null;
}

/**
 * Handles totals that didn't move on a day when the plugin should have had downloads. A late count
 * is shared out over the days it covers, in place. Returns the days whose downloads never showed up.
 */
function shareLateCounts(growth: Array<number | null>, estimated: Set<number>): Set<number> {
	const unknown = new Set<number>();
	for (let i = 0; i < growth.length; i++) {
		if (growth[i] !== 0) continue;
		let next = i;
		while (growth[next] === 0) next++;
		const usual = median(
			[...growth.slice(Math.max(0, i - 14), i), ...growth.slice(next, next + 14)].filter(
				(v): v is number => !!v
			)
		);
		if (next - i <= LONGEST_FILLED_GAP && usual >= BUSY) {
			const days = next - i + 1;
			const perDay = (growth[next] ?? 0) / days;
			// Between a rather quiet pace and a release wave. Anything larger isn't a late count.
			const late = perDay >= 0.75 * usual && perDay <= 10 * usual;
			const catchUp = late ? null : findCatchUp(growth, next, next - i);
			for (let day = i; late && day <= next; day++) {
				growth[day] = perDay;
				estimated.add(day);
			}
			for (let day = i; !late && day < next; day++) {
				if (catchUp) growth[day] = catchUp.extra / (next - i);
				(catchUp ? estimated : unknown).add(day);
			}
			if (catchUp) {
				growth[catchUp.day]! -= catchUp.extra;
				estimated.add(catchUp.day);
			}
		}
		i = next;
	}
	return unknown;
}

/** `usable` has null for every day whose downloads are not known */
function compare(usable: Array<number | null>, days: number): Comparison | null {
	const from = usable.length - days;
	if (from < days) return null;
	const sums = { value: 0, previous: 0, skipped: 0 };
	for (let day = from; day < usable.length; day++) {
		const [value, previous] = [usable[day], usable[day - days]];
		if (value === null || previous === null) {
			sums.skipped++;
			continue;
		}
		sums.value += value;
		sums.previous += previous;
	}
	if (sums.skipped * 2 > days) return null;
	return { ...sums, value: Math.round(sums.value), previous: Math.round(sums.previous) };
}

/** Whole numbers that add up to the same total as the exact values, in runs without a null */
function roundDays(values: Array<number | null>): Array<number | null> {
	let exact = 0;
	let rounded = 0;
	return values.map((value) => {
		if (value === null) return null;
		exact += value;
		// The tolerance absorbs floating point noise, so that thirds add up to whole numbers
		const whole = Math.floor(exact + 1e-6) - rounded;
		rounded += whole;
		return whole;
	});
}

/**
 * `points` are recorded totals in date order. Pass `until` to line several plugins up on the same
 * last day: the days after a plugin's last count are then unknown. Returns null when there are no
 * totals, or when the plugin has no count in the seven days up to `until`.
 */
export function buildSeries(points: DownloadPoint[], until?: string): DownloadSeries | null {
	if (!points.length) return null;
	const first = toDay(points[0].date);
	const lastCount = toDay(points[points.length - 1].date);
	const last = until ? toDay(until) : lastCount;
	if (last < lastCount || last - lastCount >= 7) return null;

	// growth[i] describes the day `first + 1 + i`
	const growth: Array<number | null> = new Array(last - first).fill(null);
	const estimated = new Set<number>();
	const steps: TotalStep[] = [];
	const gaps: CountGap[] = [];
	const left: TotalStep[] = [];
	for (let p = 1; p < points.length; p++) {
		const from = toDay(points[p - 1].date);
		const to = toDay(points[p].date);
		const change = withKept(points[p]) - withKept(points[p - 1]);
		const leaving = (points[p].kept ?? 0) - (points[p - 1].kept ?? 0);
		if (leaving) left.push({ date: points[p].date, change: leaving });
		if (change < 0) {
			steps.push({ date: points[p].date, change });
		} else if (to - from - 1 <= LONGEST_FILLED_GAP) {
			for (let day = from + 1; day <= to; day++) {
				growth[day - first - 1] = change / (to - from);
				if (day < to) estimated.add(day - first - 1);
			}
		} else {
			gaps.push({ from: toDate(from + 1), to: points[p].date, change });
		}
	}
	const unknown = shareLateCounts(growth, estimated);
	const jumps = findJumps(growth);
	for (const i of jumps) {
		steps.push({ date: toDate(first + 1 + i), change: Math.round(growth[i]!) });
	}
	steps.sort((a, b) => a.date.localeCompare(b.date));

	const usable = growth.map((value, i) => (unknown.has(i) || jumps.includes(i) ? null : value));
	const compared = Object.fromEntries(
		PERIODS.map((period) => [period, compare(usable, RANGE_DAYS[period])])
	) as DownloadSeries['compared'];

	const whole = roundDays(growth);
	const weekly: Array<number | null> = [];
	for (let end = whole.length; end > 0; end -= 7) {
		const days = whole.slice(Math.max(0, end - 7), end).filter((v): v is number => v !== null);
		weekly.unshift(days.length ? days.reduce((sum, v) => sum + v, 0) : null);
	}

	for (let day = lastCount + 1; day <= last; day++) {
		whole[day - first - 1] = 0;
		unknown.add(day - first - 1);
	}

	const uncounted: DownloadSeries['uncounted'] = [];
	weekly.forEach((_, i) => {
		const start = whole.length - 7 * (weekly.length - i);
		if (start < 0) return;
		let days = 0;
		for (let day = start; day < start + 7; day++) if (whole[day] === null || unknown.has(day)) days++;
		if (days && days <= MOST_UNCOUNTED) uncounted.push([i, days]);
	});

	const offset = Math.max(0, whole.length - DAILY_LENGTH);
	const inDaily = (days: Set<number>) =>
		[...days]
			.filter((i) => i >= offset)
			.map((i) => i - offset)
			.sort((a, b) => a - b);
	return {
		start: points[0].date,
		end: toDate(last),
		total: points[points.length - 1].count,
		kept: points[points.length - 1].kept ?? 0,
		left,
		daily: whole.slice(offset),
		estimated: inDaily(estimated),
		unknown: inDaily(unknown),
		weekly,
		uncounted,
		steps,
		gaps,
		compared
	};
}

/**
 * `weekly` for drawing: a week that missed some days is raised to what seven days like its others
 * would give. Otherwise a missed day looks like a fall. Sums use `weekly`, which has only what was
 * counted.
 */
export function steadyWeeks({
	weekly,
	uncounted
}: Pick<DownloadSeries, 'weekly' | 'uncounted'>): Array<number | null> {
	const missed = new Map(uncounted);
	return weekly.map((value, i) =>
		value === null || !missed.has(i) ? value : Math.round((value * 7) / (7 - missed.get(i)!))
	);
}

/** A count that covers more days than this says too little about any one of them */
const MOST_SHARED = 3;

/**
 * `daily` for drawing single days: null for every day that isn't known. `daily` spreads a late count
 * evenly over the days it covers. That is close for a day or two, but a plugin that was gone for
 * longer had far fewer downloads, and an even line at the bottom would look like counted days.
 */
export function knownDays({
	daily,
	estimated,
	unknown
}: Pick<DownloadSeries, 'daily' | 'estimated' | 'unknown'>): Array<number | null> {
	const known = daily.map((value, i) => (unknown.includes(i) ? null : value));
	const shared = new Set(estimated);
	for (let from = 0; from < daily.length; from++) {
		if (!shared.has(from)) continue;
		let to = from;
		while (shared.has(to + 1)) to++;
		// The day the count came back holds the same share, give or take the rounding
		if (daily[to + 1] != null && Math.abs(daily[to + 1]! - daily[to]!) <= 1) to++;
		if (to - from + 1 > MOST_SHARED) known.fill(null, from, to + 1);
		from = to;
	}
	return known;
}

/** `steadyWeeks` with null for an oldest week shorter than seven days, which would look like a rise */
export function fullWeeks(series: DownloadSeries): Array<number | null> {
	const { start, end } = series;
	const weekly = steadyWeeks(series);
	const partial = (toDay(end) - toDay(start)) % 7 !== 0;
	return partial ? [null, ...weekly.slice(1)] : weekly;
}

/**
 * Everything downloaded by the end of each week in `weekly`, carried forward over missing days.
 * Versions that Obsidian no longer counts are included.
 */
export function weeklyTotals(points: DownloadPoint[]): number[] {
	const first = toDay(points[0].date);
	const last = toDay(points[points.length - 1].date);
	const totals: number[] = [];
	let p = points.length - 1;
	for (let day = last; day > first; day -= 7) {
		while (toDay(points[p].date) > day) p--;
		totals.unshift(withKept(points[p]));
	}
	return totals;
}

export interface PeriodSum {
	/** null when nothing in the period is known */
	value: number | null;
	compared: Comparison | null;
}

/** Downloads in a range that ends on the series' last day */
export function sumRange(
	series: Pick<DownloadSeries, 'daily' | 'weekly' | 'gaps' | 'total' | 'kept' | 'end'> &
		Partial<Pick<DownloadSeries, 'compared'>>,
	range: Range
): PeriodSum {
	if (range === 'all') return { value: series.total + series.kept, compared: null };

	const byWeek = range === 'quarter' || isByWeek(range);
	const size = byWeek ? RANGE_DAYS[range] / 7 : RANGE_DAYS[range];
	const known = (byWeek ? series.weekly : series.daily)
		.slice(-size)
		.filter((v): v is number => v !== null);
	const end = toDay(series.end);
	const start = end - RANGE_DAYS[range];
	// A long gap has no daily numbers, but its growth counts when the period holds all of it
	const inGaps = series.gaps
		.filter(({ from, to }) => toDay(from) > start && toDay(to) <= end)
		.reduce((sum, { change }) => sum + change, 0);

	return {
		value: known.length ? known.reduce((sum, v) => sum + v, inGaps) : null,
		compared: series.compared?.[range] ?? null
	};
}

/**
 * Downloads added up since the start of the range, on the days that `lineDays` gives. The last value
 * is the one that `sumRange` gives. Unknown days carry the line on, and a long gap's downloads are
 * added on the day the counts came back. "All time" gives the totals with every version that was ever
 * counted, also where Obsidian lowered them.
 */
export function runningValues(series: DownloadSeries, range: Range, length: number): Array<number | null> {
	const byWeek = isByWeek(range);
	const values = (byWeek ? series.weekly : series.daily).slice(-length);
	const size = byWeek ? 7 : 1;
	const end = toDay(series.end);
	const first = end - size * values.length;
	const late = [
		...series.gaps.filter(({ from }) => range === 'all' || toDay(from) > first),
		...series.steps
			.filter(({ change }) => range === 'all' && change < 0)
			.map(({ date, change }) => ({ to: date, change }))
	];

	let sum = sumRange(series, range).value;
	const running: Array<number | null> = new Array(length).fill(null);
	for (let i = values.length - 1; i >= 0 && sum !== null; i--) {
		running[length - values.length + i] = Math.max(0, sum);
		const day = end - size * (values.length - 1 - i);
		const added = late.filter(({ to }) => toDay(to) <= day && toDay(to) > day - size);
		sum -= added.reduce((all, { change }) => all + change, values[i] ?? 0);
	}
	return running;
}

/** Days of the newest week whose downloads are unknown, so that its sum is too low */
export const uncountedDays = ({ unknown, daily }: DownloadSeries): number =>
	unknown.filter((i) => i >= daily.length - RANGE_DAYS.week).length;

/** The ranges worth offering: none that would only repeat "All time" for a young plugin. */
export function availableRanges(series: DownloadSeries): Range[] {
	const age = toDay(series.end) - toDay(series.start);
	return RANGES.filter((range) => range === 'all' || age > RANGE_DAYS[range]);
}

export interface Bucket {
	/** First and last day covered */
	from: string;
	to: string;
	value: number | null;
	estimated: boolean;
	/** What was really counted, when `value` is a week estimated from fewer than seven days */
	counted?: { downloads: number; days: number };
}

/**
 * The bars of the period before, each in the place of the bar it is compared with. Empty when the
 * periods can't be compared.
 */
export function bucketsBefore(series: DownloadSeries, range: Range): Bucket[] {
	if (range === 'all' || !series.compared[range]) return [];
	const days = RANGE_DAYS[range];
	const end = toDay(series.end) - days;
	if (isByWeek(range)) {
		const first = series.weekly.length - 2 * (days / 7);
		return steadyWeeks(series).slice(first, -days / 7).map((value, i, { length }) => {
			const to = end - 7 * (length - 1 - i);
			return { from: toDate(to - 6), to: toDate(to), value, ...missedDays(series, first + i) };
		});
	}
	const offset = series.daily.length - 2 * days;
	return series.daily.slice(offset, offset + days).map((value, i) => {
		const date = toDate(end - days + 1 + i);
		return {
			from: date,
			to: date,
			value: series.unknown.includes(offset + i) ? null : value,
			estimated: series.estimated.includes(offset + i)
		};
	});
}

/** How a week that missed some days says so */
function missedDays({ weekly, uncounted }: DownloadSeries, week: number) {
	const missed = uncounted.find(([index]) => index === week);
	return missed
		? { estimated: true, counted: { downloads: weekly[week]!, days: 7 - missed[1] } }
		: { estimated: false };
}

/** Bars for one plugin: days up to three months, weeks beyond that. */
export function buckets(series: DownloadSeries, range: Range): Bucket[] {
	const end = toDay(series.end);
	const start = toDay(series.start) + 1;
	const byDay =
		range === 'week' ||
		range === 'month' ||
		range === 'quarter' ||
		(range === 'all' && end - start < RANGE_DAYS.quarter);

	if (byDay) {
		const days = series.daily.slice(range === 'all' ? 0 : -RANGE_DAYS[range]);
		const offset = series.daily.length - days.length;
		return days.map((value, i) => {
			const date = toDate(end - days.length + 1 + i);
			return {
				from: date,
				to: date,
				value: series.unknown.includes(offset + i) ? null : value,
				estimated: series.estimated.includes(offset + i)
			};
		});
	}

	const all = steadyWeeks(series);
	const weeks = range === 'all' ? all : all.slice(-RANGE_DAYS[range] / 7);
	const first = all.length - weeks.length;
	return weeks.map((value, i) => {
		const to = end - 7 * (weeks.length - 1 - i);
		return { from: toDate(Math.max(start, to - 6)), to: toDate(to), value, ...missedDays(series, first + i) };
	});
}

/**
 * The days on which `lineValues` gives a value, for a chart that ends on `end`. `periods` is 2 to
 * begin with the period before.
 */
export function lineDays(range: Range, end: string, weekCount: number, periods = 1): string[] {
	const byWeek = isByWeek(range);
	const length =
		range === 'all' ? weekCount : periods * (byWeek ? RANGE_DAYS[range] / 7 : RANGE_DAYS[range]);
	const step = byWeek ? 7 : 1;
	return Array.from({ length }, (_, i) => toDate(toDay(end) - step * (length - 1 - i)));
}

/**
 * Points for comparing plugins. A week shows each day. A month and three months show downloads a day
 * averaged over the seven days up to each point, so that quiet weekends don't make every line
 * zigzag. Longer ranges show each week's downloads.
 */
export function lineValues(
	series: Pick<DownloadSeries, 'daily' | 'weekly' | 'uncounted' | 'unknown'>,
	range: Range,
	length: number
): Array<number | null> {
	let values: Array<number | null>;
	const daily = series.daily.map((value, i) => (series.unknown.includes(i) ? null : value));
	if (range === 'week') values = daily;
	else if (isByWeek(range)) values = steadyWeeks(series);
	else {
		values = daily.map((_, i) => {
			if (i < 6) return null;
			const known = daily.slice(i - 6, i + 1).filter((v): v is number => v !== null);
			return known.length < 4 ? null : known.reduce((sum, v) => sum + v, 0) / known.length;
		});
	}
	const shown = values.slice(-length);
	return [...new Array(length - shown.length).fill(null), ...shown];
}
