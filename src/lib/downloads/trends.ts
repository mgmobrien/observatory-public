/** The data behind a chart that ranks plugins by downloads in the chosen period. */
import { RANGES, steadyWeeks, sumRange, type DownloadSeries, type Range } from './series';

export interface TrendPlugin {
	id: string;
	name: string;
	series: DownloadSeries;
}

export interface Trends {
	end: string;
	/** Every plugin that leads in at least one range */
	plugins: TrendPlugin[];
	/** Plugin ids, most downloaded first */
	leaders: Record<Range, string[]>;
	/** Downloads of all the plugins being compared, for showing shares. Its weeks are `steadyWeeks`. */
	all: Pick<DownloadSeries, 'daily' | 'weekly' | 'uncounted' | 'unknown' | 'gaps' | 'total' | 'kept'>;
}

export const LEADER_COUNT = 6;

function addUp(lists: Array<Array<number | null>>): Array<number | null> {
	const sums: number[] = new Array(Math.max(0, ...lists.map((list) => list.length))).fill(0);
	for (const list of lists) {
		const offset = sums.length - list.length;
		list.forEach((value, i) => (sums[offset + i] += value ?? 0));
	}
	return sums;
}

/** Every candidate's series has to end on `end`, which `buildSeries` takes care of. */
export function buildTrends(candidates: TrendPlugin[], end: string, count = LEADER_COUNT): Trends {
	const misaligned = candidates.find(({ series }) => series.end !== end);
	if (misaligned) throw new Error(`${misaligned.id} ends on ${misaligned.series.end}, not ${end}`);
	const plugins = candidates;

	const leaders = Object.fromEntries(
		RANGES.map((range) => [
			range,
			plugins
				.map(({ id, series }) => ({ id, value: sumRange(series, range).value ?? 0 }))
				.sort((a, b) => b.value - a.value)
				.slice(0, count)
				.map(({ id }) => id)
		])
	) as Record<Range, string[]>;
	const shown = new Set(Object.values(leaders).flat());

	return {
		end,
		plugins: plugins.filter(({ id }) => shown.has(id)),
		leaders,
		all: {
			daily: addUp(plugins.map(({ series }) => series.daily)),
			weekly: addUp(plugins.map(({ series }) => steadyWeeks(series))),
			uncounted: [],
			unknown: [],
			gaps: [],
			total: plugins.reduce((sum, { series }) => sum + series.total, 0),
			kept: plugins.reduce((sum, { series }) => sum + series.kept, 0)
		}
	};
}
