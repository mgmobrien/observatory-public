/**
 * A plugin's downloads as one line, cut into the stretches in which each version was the newest.
 *
 * A stretch starts on the day the version was released on GitHub, or on the day we first saw it in
 * Obsidian's counts when that was earlier or is all we know. Beta versions never start one, and
 * neither does an old version that comes back into the counts.
 */
import { packLine, unpackLine } from './downloads/packed-line';
import { toDate, toDay } from './downloads/series';
import { compareVersions, newReleases, withKept, type DownloadPoint } from './utils/plugin-history';

export interface VersionLine {
	/** The day of the first count */
	start: string;
	/** Packed: the first total, then the change on each day, with nothing for a day without a count */
	counts: string;
	/** Oldest first: version, days from `start` (negative when it was out before), and 1 when that is the day we first saw it */
	versions: Array<[string, number, 1?]>;
}

/** Later releases with lower numbers that show a high number to be a stray one */
const STRAY_AFTER = 3;

export function prepareVersionLine(
	points: DownloadPoint[],
	/** [version, first seen date] */
	seen: Array<[string, string]>,
	releases?: { published: Record<string, string>; early: string[] }
): VersionLine | null {
	if (points.length < 2) return null;
	const start = toDay(points[0].date);
	const counts: Array<number | null> = [];
	points.forEach((point, i) => {
		counts[toDay(point.date) - start] = withKept(point) - (i ? withKept(points[i - 1]) : 0);
	});

	const early = new Set(releases?.early);
	const dated = seen
		.filter(([version]) => !early.has(version))
		.map(([version, firstSeen]) => {
			const published = releases?.published[version];
			// A project that moved has all its releases dated to the move
			const known = published !== undefined && published <= firstSeen;
			return { version, date: known ? published : firstSeen, known };
		});
	const settled = dated.filter(
		({ version, date }) =>
			dated.filter((other) => other.date > date && compareVersions(other.version, version) < 0)
				.length < STRAY_AFTER
	);
	const known = new Map(dated.map((version) => [version.version, version.known]));
	const versions = newReleases(settled.map(({ version, date }) => [version, date])).map(
		([version, date]): VersionLine['versions'][number] =>
			known.get(version)
				? [version, toDay(date) - start]
				: [version, toDay(date) - start, 1]
	);
	if (!versions.length) return null;
	return {
		start: points[0].date,
		counts: packLine(Array.from(counts, (count) => count ?? null)),
		versions
	};
}

export type Detail = 'each' | 'minor' | 'major';

export interface Stretch {
	/** The version, or the start of the number that a group shares, such as 2.3 */
	name: string;
	/** Days from the line's start: from the release up to the day the next one took over */
	from: number;
	to: number;
	/** The newest version in it */
	latest: string;
	/** Every version in it, oldest first */
	versions: string[];
	/** The first day is the one on which we first saw it */
	guessed: boolean;
	/** It was out before the first count */
	before: boolean;
}

const groupName = (version: string, detail: Detail): string => {
	const parts = /^v?(\d+)(?:\.(\d+))?/.exec(version);
	if (detail === 'each' || !parts) return version;
	return detail === 'major' ? `${parts[1]}.x` : `${parts[1]}.${parts[2] ?? 0}`;
};

/** The stretches at one level of detail. `last` is the last day with a count. */
export function cutLine(versions: VersionLine['versions'], detail: Detail, last: number): Stretch[] {
	const stretches: Stretch[] = [];
	for (const [version, day, guessed] of versions) {
		if (day > last) break;
		const from = Math.max(0, day);
		const name = groupName(version, detail);
		const open = stretches.at(-1);
		if (open?.name === name) {
			open.versions.push(version);
			open.latest = version;
			continue;
		}
		// Of several on one day, or before the first count, only the last was the newest
		if (open?.from === from) stretches.pop();
		else if (open) open.to = from;
		stretches.push({ name, from, to: last, latest: version, versions: [version], guessed: !!guessed, before: day < 0 });
	}
	return stretches;
}

/** The groups that a line of versions is best cut into */
export const groupsOf = (versions: VersionLine['versions'], last: number): Exclude<Detail, 'each'> =>
	cutLine(versions, 'minor', last).length <= MOST_STRETCHES ? 'minor' : 'major';

/** A group that someone looked at closely, by its name */
export const findGroup = (versions: VersionLine['versions'], last: number, name: string | undefined): Stretch | null =>
	(name &&
		(['minor', 'major'] as const)
			.flatMap((detail) => cutLine(versions, detail, last))
			.find((stretch) => stretch.name === name && stretch.versions.length > 1)) ||
	null;

/** Recorded totals by day, with missing days filled in evenly */
export function readTotals({ counts }: Pick<VersionLine, 'counts'>): number[] {
	const totals: number[] = [];
	let total = 0;
	unpackLine(counts).forEach((change, day) => {
		if (change === null) return;
		const before = total;
		const previous = totals.length - 1;
		total += change;
		for (let d = previous + 1; d <= day; d++) {
			totals[d] = previous < 0 ? total : before + (change * (d - previous)) / (day - previous);
		}
	});
	return totals;
}

/** Downloads in the seven days up to each day, or null where Obsidian's total fell */
export const weeklyRate = (totals: number[], fell: Set<number>): Array<number | null> =>
	totals.map((total, day) => {
		if (day < 7) return null;
		for (let d = day - 6; d <= day; d++) if (fell.has(d)) return null;
		return Math.round(total - totals[day - 7]);
	});

/** Days on which the total went down */
export const falls = (totals: number[]): Set<number> =>
	new Set(totals.flatMap((total, day) => (day && total < totals[day - 1] ? [day] : [])));

/** More colors than this at once are better seen in groups */
const MOST_STRETCHES = 24;
/** A group that takes up more of the chart than this would paint it in a single color */
const LARGEST_GROUP = 0.65;

/** The level of detail that a period is best seen in */
export function bestDetail(versions: VersionLine['versions'], from: number, last: number): Detail {
	const inView = (detail: Detail) => cutLine(versions, detail, last).filter(({ to }) => to > from);
	if (inView('each').length <= MOST_STRETCHES) return 'each';
	for (const detail of ['minor', 'major'] as const) {
		const groups = inView(detail);
		if (groups.length > MOST_STRETCHES) continue;
		const largest = Math.max(...groups.map((group) => group.to - Math.max(from, group.from)));
		return largest > LARGEST_GROUP * (last - from) ? 'each' : detail;
	}
	return 'each';
}

/** Downloads in a stretch, without the days on which Obsidian's total fell or was put right */
export function downloadsIn(
	{ from, to }: Pick<Stretch, 'from' | 'to'>,
	totals: number[],
	skipped: Set<number>
): number {
	let sum = from === 0 ? totals[0] : 0;
	for (let day = from + 1; day <= to; day++) {
		if (!skipped.has(day)) sum += totals[day] - totals[day - 1];
	}
	return Math.round(sum);
}

export const dayOf = (line: Pick<VersionLine, 'start'>, day: number) => toDate(toDay(line.start) + day);

/** Days with counts that make the chart worth drawing, given that at least two versions share it */
const FEWEST_DAYS = 14;
export function drawsVersions(line: VersionLine | null | undefined): line is VersionLine {
	if (!line) return false;
	const last = readTotals(line).length - 1;
	return last >= FEWEST_DAYS && cutLine(line.versions, 'each', last).length > 1;
}
