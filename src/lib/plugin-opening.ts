/**
 * What a plugin page opens with: one sentence, and the numbers beside it.
 *
 * The sentences are the same for every plugin and only state what the numbers show. They never
 * recommend a plugin or advise against one. A plugin that left Obsidian's list gets no sentence,
 * because the page opens with that news instead.
 */
import type { MaintenanceRecord } from './components/observatory/PluginMaintenance/utils/maintenanceSignal';
import { formatCount, formatDate, longDate } from './downloads/axis';
import { compareText, dayCount } from './downloads/change';
import { sumRange, toDay, uncountedDays, type Comparison, type DownloadSeries } from './downloads/series';
import type { PluginPageData } from './page-data';
import type { Place } from './places';
import type { SameAge } from './same-age';
import { latestIsClear, newReleases } from './utils/plugin-history';

const NEW_DAYS = 14;
const FEW_DOWNLOADS = 200;
/** Six months of weekly downloads */
const SPARK_WEEKS = 26;

export interface PluginOpening {
	headline: string | null;
	note: string | null;
	week: {
		value: number | null;
		change: string;
		weeks: Array<number | null>;
		/** Last day of the newest week */
		end: string;
	} | null;
	lastVersion: {
		ago: string;
		label: string;
		/** False when it has the highest number, but lower ones appeared later */
		isLatest: boolean;
		count: number;
		/** Days with new versions, oldest first, and where each falls between the first count (0) and today (1) */
		marks: Array<{ at: number; date: string; version: string }>;
		from: string;
	} | null;
	category: (NonNullable<PluginPageData['categoryWeek']> & { id: string; name: string }) | null;
	total: {
		value: number | null;
		rank: number | null;
		of: number;
		/** "Up 4 places in four weeks", or empty when unknown */
		moved: string;
		tied: number;
		around: Place[];
	};
	lastCounted: string | null;
}

interface Facts {
	metadata: PluginPageData['metadata'];
	categoryName?: string;
	categoryWeek?: PluginPageData['categoryWeek'];
	totalRank?: PluginPageData['totalRank'];
	sameAge?: SameAge;
	departed: boolean;
	maintenance?: MaintenanceRecord;
	series: DownloadSeries | null;
	/** [version, first seen date], oldest first */
	versions: Array<[string, string]>;
	now: Date;
}

const plural = (count: number, unit: string) =>
	`${formatCount(count)} ${unit}${count === 1 ? '' : 's'}`;

/** "12 days", "20 months" or "3 years" */
export function timeSpan(days: number): string {
	if (days < 60) return plural(days, 'day');
	if (days < 730) return plural(Math.floor(days / 30.44), 'month');
	return plural(Math.floor(days / 365.25), 'year');
}

export function ordinal(value: number): string {
	const tens = value % 100;
	const suffix = tens > 10 && tens < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][value % 10] ?? 'th');
	return `${formatCount(value)}${suffix}`;
}

function describeSize({ metadata, categoryName, categoryWeek, totalRank, sameAge }: Facts): string {
	if (categoryWeek && categoryWeek.of >= 50 && categoryName) {
		if (categoryWeek.rank === 1) return `The most downloaded plugin in ${categoryName} this week`;
		if (categoryWeek.rank <= 10)
			return `One of the ten most downloaded plugins in ${categoryName} this week`;
	}
	if (sameAge) {
		const share = sameAge.fewer / sameAge.plugins;
		if (share >= 0.9) return 'More downloads than nine in ten plugins had at its age';
		if (share >= 0.6) return 'More downloads than most plugins had at its age';
		if (share >= 0.4) return 'About as many downloads as a typical plugin of its age';
		return `A plugin with ${plural(metadata.totalDownloads, 'download')} so far`;
	}
	if (totalRank && totalRank.rank <= totalRank.of / 10)
		return `In the top 10% of Obsidian plugins by total downloads`;
	return `A plugin with ${plural(metadata.totalDownloads, 'download')} so far`;
}

interface LastVersion {
	date: string;
	/** Days since `date` */
	days: number;
	/** The first version is still the only one */
	only: boolean;
	/** It was there when counts resumed after a long gap, so it can be older than `date` */
	late: boolean;
	/** GitHub has it, but Obsidian's counts don't show it yet */
	onGitHub: boolean;
}

function describeHeadline(facts: Facts, age: number, version: LastVersion | null): string {
	if (age < NEW_DAYS) {
		return age === 0
			? 'A new plugin that arrived today'
			: `A new plugin that arrived ${plural(age, 'day')} ago`;
	}
	const size = describeSize(facts);
	if (!version) return size;
	const { days, date, only, late, onGitHub } = version;
	// The tile below names the newest version that Obsidian counts, which is an older one
	const what = onGitHub ? 'a new version on GitHub' : 'a new version';
	const month = formatDate(date, { month: 'long', year: 'numeric' });
	if (days > 365) return `${size}, with no new version since ${month}`;
	if (only) return `${size}, still on its first version`;
	if (late) return size;
	if (days === 0) return `${size}, with ${what} today`;
	if (days < 60) return `${size}, with ${what} ${plural(days, 'day')} ago`;
	return `${size}, with its latest version from ${month}`;
}

function describeNote(
	{ metadata, maintenance }: Facts,
	age: number,
	version: LastVersion | null
): string {
	if (maintenance?.archived)
		return 'Its author has archived the code on GitHub, so it is unlikely to get further changes.';
	if (version && version.days > 365)
		return 'That alone doesn’t mean it is broken, because a finished plugin can go a long time without needing a change.';
	if (age < NEW_DAYS) return 'It is too new for the numbers to say much yet.';
	if (metadata.totalDownloads < FEW_DOWNLOADS)
		return 'It has too few downloads for the numbers to say much yet.';
	return 'Obsidian counts every update as a download, so these numbers can’t tell you how many people use it.';
}

function describeChange(compared: Comparison | null, uncounted: number): string {
	const missed = uncounted ? `, with ${dayCount(uncounted)} not counted` : '';
	if (!compared) return missed;
	const { value, previous, skipped } = compared;
	// The sums hold different days, so only a percentage is fair
	if (skipped) return `${missed}. On the days counted in both weeks: ${compareText({ ...compared, skipped: 0 })}`;
	if (value === previous) return ', the same as the week before';
	return `, ${value > previous ? 'up' : 'down'} from ${formatCount(previous)} the week before`;
}

function describeMove(moved: number | null): string {
	if (moved === null) return '';
	if (moved === 0) return 'The same place as four weeks ago';
	return `${moved > 0 ? 'Up' : 'Down'} ${plural(Math.abs(moved), 'place')} in four weeks`;
}

export function prepareOpening(facts: Facts): PluginOpening {
	const {
		metadata,
		categoryName,
		categoryWeek,
		totalRank,
		departed,
		maintenance,
		series,
		versions,
		now
	} = facts;
	const today = Math.floor(now.getTime() / 86_400_000);
	const daysSince = (date: string) => Math.max(0, today - Math.floor(toDay(date)));

	// A few plugins were counted before the day they are said to have joined
	const [arrived] = [metadata.birthdate, series?.start]
		.filter((date): date is string => !!date)
		.sort();
	const age = arrived ? daysSince(arrived) : 0;
	const releases = newReleases(versions);
	const [label, seen] = releases[releases.length - 1] ?? [];
	// GitHub can know of a release that Obsidian's counts don't show yet
	const released = maintenance?.latestReleaseAt?.slice(0, 10);
	const onGitHub = seen !== undefined && released !== undefined && released > seen;
	const date = onGitHub ? released : seen;
	const clear = latestIsClear(versions);
	const version =
		date && (clear || onGitHub)
			? {
					date,
					days: daysSince(date),
					only: versions.length === 1 && !onGitHub,
					late: !onGitHub && (series?.gaps.some(({ to }) => to === date) ?? false),
					onGitHub
				}
			: null;

	const from = series?.start ?? seen;
	const span = from ? Math.max(1, daysSince(from)) : 1;
	const week = !departed && series ? sumRange(series, 'week') : null;
	const uncounted = series ? uncountedDays(series) : 0;
	const total = metadata.totalDownloads;

	return {
		headline: departed ? null : describeHeadline(facts, age, version),
		note: departed ? null : describeNote(facts, age, version),
		week: week && {
			value: week.value,
			change: week.value === null ? '' : describeChange(week.compared, uncounted),
			weeks: series!.weekly.slice(-SPARK_WEEKS),
			end: series!.end
		},
		lastVersion:
			seen && from
				? {
						ago: timeSpan(daysSince(seen)),
						label,
						isLatest: clear,
						count: versions.length,
						// Of several versions on one day, the last one stands for them
						marks: [
							...new Map((clear ? releases : versions).map(([version, date]) => [date, version]))
						]
							.sort(([a], [b]) => a.localeCompare(b))
							.map(([date, version]) => ({
								at: +Math.min(1, Math.max(0, 1 - daysSince(date) / span)).toFixed(4),
								date,
								version
							})),
						from
					}
				: null,
		category:
			!departed && categoryWeek && categoryName
				? { ...categoryWeek, id: metadata.category, name: categoryName }
				: null,
		total: {
			// Obsidian never reported a count for a few departed plugins
			value: departed && !total ? null : total,
			// Plugins without a download share the last places, which says nothing
			rank: (!departed && total && totalRank?.rank) || null,
			of: totalRank?.of ?? 0,
			moved: describeMove(totalRank?.moved ?? null),
			tied: totalRank?.tied ?? 0,
			around: totalRank?.around ?? []
		},
		lastCounted: departed && series ? longDate(series.end) : null
	};
}
