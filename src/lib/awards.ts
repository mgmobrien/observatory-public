/**
 * The monthly awards: in each category and subcategory, the plugin with the most reported downloads
 * in a calendar month. The rules are explained in docs/awards.md.
 *
 * Imports here are relative because the nightly script runs outside Vite.
 */
import { buildSeries, toDate, toDay } from './downloads/series';
import { withKept, type DownloadPoint } from './utils/plugin-history';

/** The first month with awards */
export const FIRST_MONTH = '2026-11';
/** A field with fewer plugins, or a winner with fewer downloads, gets no award that month */
export const RULE = { plugins: 20, downloads: 500 };
/** Days of counts after a month that are needed to tell a real surge from a correction */
export const SETTLING_DAYS = 5;
/** How far the counts at both ends of a month may be from the month's first and last day */
const MOST_DAYS_OFF = 3;
/** Saved for each award, so that its page never depends on what is counted later */
const NAMED = 10;
const STARS = 150;

export interface AwardPlace {
	id: string;
	name: string;
	downloads: number;
}

export interface Award {
	/** The category or subcategory. No two of them share an id. */
	id: string;
	name: string;
	/** What its winner is the most downloaded plugin for, in everyday words. See award-jobs.ts. */
	job: string;
	/** Of a subcategory: the category it is part of */
	category?: { id: string; name: string };
	/** How many plugins were compared */
	plugins: number;
	/** The winner and the ones behind it */
	places: AwardPlace[];
	/** Downloads of the most downloaded plugins, for drawing them. The winner is first. */
	downloads: number[];
}

/** src/lib/data/observatory-derived/awards/<month>.json. Written once and never changed. */
export interface AwardMonth {
	/** Such as 2026-11 */
	month: string;
	/** Last day of counts when the results were saved */
	countedThrough: string;
	rule: typeof RULE;
	awards: Award[];
}

export interface AwardPageData {
	month: string;
	countedThrough: string;
	rule: typeof RULE;
	award: Award;
	/** The page of the category or subcategory. null once it no longer exists. */
	fieldPage: string | null;
	/** Every month in which this field gave an award, newest first */
	months: Array<{ month: string; winner: string }>;
}

export interface AwardMonthPageData extends Omit<AwardMonth, 'awards'> {
	awards: Array<
		Omit<Award, 'places' | 'downloads'> & {
			winner: AwardPlace;
		}
	>;
	months: string[];
}

/** An award that a plugin won, for its page and its maker's */
export interface PluginAward {
	month: string;
	id: string;
	job: string;
	/** How many plugins were compared */
	plugins: number;
	/** The plugin's name, where the awards of several stand together */
	plugin?: string;
}

export const isMonth = (value: string) => /^20\d\d-(0[1-9]|1[0-2])$/.test(value);
export const nextMonth = (month: string) => toDate(toDay(`${month}-01`) + 31).slice(0, 7);
export const lastDayOf = (month: string) => toDate(toDay(`${nextMonth(month)}-01`) - 1);
export const monthName = (month: string) =>
	new Date(`${month}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const awardPath = (month: string, id: string) => `/awards/${month}/${id}`;
/** What a badge says before the job */
export const AWARD_LEAD = 'Most downloaded Obsidian plugin for';
export const awardTitle = (job: string) => `${AWARD_LEAD} ${job}`;
/** The whole award in one line, such as for a badge that doesn't load */
export const winnerTitle = ({ places: [winner], job }: Pick<Award, 'places' | 'job'>, month: string) =>
	`${winner.name}: ${awardTitle(job)[0].toLowerCase()}${awardTitle(job).slice(1)}, ${monthName(month)}`;

/** Months that are over and settled by `dataDate` */
export function finishedMonths(dataDate: string): string[] {
	const months: string[] = [];
	for (
		let month = FIRST_MONTH;
		toDay(lastDayOf(month)) + SETTLING_DAYS <= toDay(dataDate);
		month = nextMonth(month)
	)
		months.push(month);
	return months;
}

/**
 * Reported downloads in a month, without the days on which Obsidian corrected a total. null when
 * there were no counts near the end of the month.
 */
export function downloadsIn(points: DownloadPoint[], month: string): number | null {
	const end = lastDayOf(month);
	const before = toDate(toDay(`${month}-01`) - 1);
	const last = points.findLast(({ date }) => date <= end);
	const known = points.findLast(({ date }) => date <= before);
	// After a longer gap, nobody knows how much of the rise belongs to this month. So the month then
	// starts at its own first count, which can only make a plugin's number too low.
	const first =
		known && toDay(before) - toDay(known.date) <= MOST_DAYS_OFF
			? known
			: points.find(({ date }) => date > before);
	if (!first || !last || last.date <= first.date) return null;
	if (toDay(end) - toDay(last.date) > MOST_DAYS_OFF) return null;
	// Later days show whether a jump at the end of the month was a correction
	const settled = points.filter(({ date }) => toDay(date) <= toDay(end) + SETTLING_DAYS);
	const corrections = buildSeries(settled)!
		.steps.filter(({ date }) => date > first.date && date <= last.date)
		.reduce((sum, { change }) => sum + change, 0);
	return Math.max(0, withKept(last) - withKept(first) - corrections);
}

export interface Contender {
	id: string;
	name: string;
	/** Every category and subcategory that lists it */
	fields: string[];
	points: DownloadPoint[];
}

export function judge(
	month: string,
	countedThrough: string,
	fields: Array<Pick<Award, 'id' | 'name' | 'job' | 'category'>>,
	contenders: Contender[]
): AwardMonth {
	const placesIn = new Map(fields.map(({ id }) => [id, [] as AwardPlace[]]));
	for (const { id, name, points, fields } of contenders) {
		const downloads = points.length ? downloadsIn(points, month) : null;
		if (downloads === null) continue;
		for (const field of new Set(fields)) placesIn.get(field)?.push({ id, name, downloads });
	}
	const awards = fields.flatMap((field) => {
		const places = placesIn
			.get(field.id)!
			.sort((a, b) => b.downloads - a.downloads || a.id.localeCompare(b.id));
		if (places.length < RULE.plugins || places[0].downloads < RULE.downloads) return [];
		return [
			{
				...field,
				plugins: places.length,
				places: places.slice(0, NAMED),
				downloads: places.slice(0, STARS).map(({ downloads }) => downloads)
			}
		];
	});
	return { month, countedThrough, rule: RULE, awards };
}
