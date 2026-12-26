/**
 * Known problems in Obsidian's counts. The charts show the counts as reported and mark these
 * beside them.
 */
import { formatCount, longDate } from './axis';
import { toDate, toDay, type DownloadSeries } from './series';

/** Counts fell to about a quarter for every plugin, then recovered */
export const DIP = { from: '2026-03-13', to: '2026-03-25' };
/** Many days repeated the previous total, and the next one held two days of downloads */
const LATE_COUNTS = { from: '2026-06-16', to: '2026-09-06' };

const overlaps = (period: { from: string; to: string }, from: string, to: string) =>
	period.from <= to && period.to >= from;

export const DIP_NOTE =
	"Obsidian's counts fell for every plugin from March 13 to 25, 2026, and we don't know why.";

export const AUTOMATED_NOTE =
	'Part of these changes comes from automated requests, which grew from July 2026 and mostly stopped in early November.';

/** Obsidian counts an update like a new download */
export const UPDATES_NOTE = 'Downloads include updates, so a new version often brings a wave of them.';

/** Marks on the line of all downloads, where it moves for a reason that is not people */
export const MOMENTS: Array<{ from: string; to: string; says: string; href?: string }> = [
	{ ...DIP, says: "Counts fell for every plugin, and we don't know why" },
	{
		from: '2026-11-01',
		to: '2026-11-12',
		says: 'Automated downloads mostly stopped',
		href: '/guides/falling-downloads'
	}
];

/** Why a total is higher than the one that Obsidian gives, or null when they are the same */
export function keptNote(name: string, { kept, left, total }: DownloadSeries): string | null {
	if (!kept) return null;
	const { date, change } = left.reduce((most, one) => (one.change > most.change ? one : most));
	const when =
		change > 0.9 * kept
			? `On ${longDate(date)}, Obsidian stopped counting some of ${name}'s versions.`
			: `Obsidian no longer counts some of ${name}'s versions.`;
	return `${when} Their ${formatCount(kept)} ${kept === 1 ? 'download is' : 'downloads are'} still included here, so this total is higher than Obsidian's own ${formatCount(total)}.`;
}

/** The same for a chart of several plugins, in one sentence */
export function keptNotes(plugins: Array<{ name: string; series: DownloadSeries }>): string | null {
	const differ = plugins.filter(({ series }) => series.kept);
	if (!differ.length) return null;
	const amounts = differ.map(({ name, series }) => `${formatCount(series.kept)} for ${name}`);
	return `These totals include versions that Obsidian no longer counts, so they are higher than its own: by ${amounts.join(', ')}.`;
}

export function countNotes(
	name: string,
	{ steps, total, unknown, daily, end, gaps }: DownloadSeries,
	from: string,
	to: string,
	/** What one point covers. An average leaves unknown days out. */
	points: 'day' | 'average' | 'week'
): string[] {
	const notes: string[] = [];
	if (points === 'day' && overlaps(LATE_COUNTS, from, to)) {
		notes.push(
			'From mid-June to early September 2026, counts often arrived a day late, so we split the late count evenly over the days it covers. Those bars are lighter.'
		);
	}
	const uncounted = unknown
		.map((i) => toDate(toDay(end) - (daily.length - 1 - i)))
		.filter((date) => date >= from && date <= to);
	const [latest] = uncounted.slice(-1);
	if (points === 'week' && latest && toDay(end) - toDay(latest) < 7) {
		notes.push(
			`Obsidian didn't update ${name}'s count on ${longDate(latest)}, so its last week is an estimate from the other days.`
		);
	}
	if (points === 'day' && uncounted.length) {
		notes.push(
			uncounted.length === 1
				? `Obsidian didn't update ${name}'s count on ${longDate(uncounted[0])}, so downloads on that day are unknown.`
				: `Obsidian didn't update ${name}'s count on ${uncounted.length} of these days, so downloads on those days are unknown.`
		);
	}
	for (const gap of gaps.filter((gap) => overlaps(gap, from, to) && gap.change > 0).slice(-2)) {
		notes.push(
			`Obsidian gave no count for ${name} from ${longDate(gap.from)} until ${longDate(gap.to)}. Its total rose by ${formatCount(gap.change)} in that time, but we can't say on which days.`
		);
	}
	// A total that slips by a handful isn't worth a sentence
	const large = steps.filter(
		({ date, change }) => date >= from && date <= to && (change > 0 || -change >= Math.max(20, total / 100))
	);
	for (const { date, change } of large.slice(-3)) {
		notes.push(
			change < 0
				? `Obsidian lowered ${name}'s total by ${formatCount(-change)} on ${longDate(date)}, so downloads on that day are unknown.`
				: `${name}'s total rose by ${formatCount(change)} on ${longDate(date)}, far more than on the days around it. That looks like a correction by Obsidian, not real downloads.`
		);
	}
	return notes;
}
