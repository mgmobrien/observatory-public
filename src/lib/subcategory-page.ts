/**
 * What the page of a subcategory shows, worked out from the counts when the site is built.
 *
 * The words come from two places. `src/lib/data/subcategory-texts` holds what a subcategory is, the
 * jobs people come for and a weekly note. Everything else, such as who leads and what is new, is chosen
 * and filled in by `subcategory-news.ts` from the counts of the day.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { assignColors, MAX_LINES } from './downloads/colors';
import { changeOf } from './downloads/change';
import { sumRange, toDay, uncountedDays, type DownloadSeries } from './downloads/series';
import type { Subcategory } from './subcategories';
import type { TwoByTwo } from './two-by-two';
import { findNews, type NewsItem, type Text } from './subcategory-news';

/** A subcategory with the name of its category */
export type NamedSubcategory = Omit<Subcategory, 'category'> & {
	category: { id: string; name: string };
};

/** The part that is written, in src/lib/data/subcategory-texts/{id}.json */
export interface SubcategoryText {
	/** What it is and what to know before choosing, for someone who has never looked */
	about: string;
	/** What people come here to get done, most common first, as ids in src/lib/data/jobs.json */
	jobs: string[];
	/** What changed in one week and why it matters. Its numbers were filled in when it was written. */
	note?: { end: string; text: string };
}

/** Something people want to get done, with the same name and plugins on every page that shows it */
export interface Job {
	want: string;
	tip?: string;
	plugins: string[];
}

export interface SubcategoryPlugin {
	id: string;
	name: string;
	description: string;
	/** null when no day of the week was counted */
	week: number | null;
	change: number | null;
	/** The newest week misses a day */
	uncounted?: number;
	/** Downloads in each of the last weeks, newest last */
	weeks: Array<number | null>;
	/** Day of the first count */
	since: string;
	/** Day the latest version appeared */
	version: string | null;
	/** What it is mainly for, when that is another subcategory. It counts in full in both. */
	mainly?: string;
}

/** The periods of the opening chart, as numbers of weeks */
export const SPANS = [13, 26, 52, 156] as const;
export type Span = (typeof SPANS)[number];

export interface Bands {
	/** Weeks held, the last of which ends on the page's `dataDate` */
	weeks: number;
	plugins: Array<{
		id: string;
		name: string;
		color: number;
		weeks: Array<number | null>;
	}>;
	/** Which of them are drawn in each span, largest first */
	shown: Partial<Record<Span, string[]>>;
	/** Downloads of the whole subcategory */
	all: number[];
}

/** Another subcategory, small enough to draw as a card */
export interface SubcategoryCard {
	id: string;
	name: string;
	description: string;
	count: number;
	week: number;
	/** The largest ones and the rest, as shares of each week, for a strip of color */
	strip: Array<{ name: string; weeks: number[] }>;
}

export interface SubcategoryPageData {
	category: { id: string; name: string };
	subcategory: { id: string; name: string; description: string };
	/** Last day of the newest week */
	dataDate: string;
	count: number;
	week: number;
	change: number | null;
	/** The sentence under the title */
	opening: Text;
	about: string | null;
	note: { end: string; text: Text } | null;
	bands: Bands | null;
	news: NewsItem[];
	choices: Job[];
	/** Plugins in the choices that this subcategory doesn't list */
	guests: SubcategoryPlugin[];
	/** Most downloaded this week first */
	plugins: SubcategoryPlugin[];
	siblings: SubcategoryCard[];
	/** What sets its plugins apart, for the subcategories whose plugins compete */
	twoByTwo?: TwoByTwo;
}

export interface Member {
	id: string;
	name: string;
	description: string;
	series: DownloadSeries;
	mainly?: string;
	/** [version, day it appeared], oldest first, without old ones that came back */
	releases: Array<[string, string]>;
}

/** One color is kept for all the others */
const BAND_COUNT = MAX_LINES - 1;
/** Plugins that the opening sentence can name */
const NAMED_COUNT = 3;
const LINE_WEEKS = 26;
/** From 3 downloads to 6 is twice as many, and means nothing */
const FEWEST_COMPARED = 30;
const STRIP_WEEKS = 26;
const STRIP_BANDS = 3;

const weekOf = ({ series }: Member) => sumRange(series, 'week').value ?? 0;
const sum = (values: Array<number | null>) => values.reduce<number>((all, v) => all + (v ?? 0), 0);

const mostThisWeek = (a: Member, b: Member) =>
	weekOf(b) - weekOf(a) || a.name.localeCompare(b.name);

function describePlugin({
	id,
	name,
	description,
	series,
	releases,
	mainly
}: Member): SubcategoryPlugin {
	const { value, compared } = sumRange(series, 'week');
	const change =
		Math.max(compared?.value ?? 0, compared?.previous ?? 0) < FEWEST_COMPARED
			? null
			: changeOf(compared);
	return {
		id,
		name,
		description,
		week: value,
		change: change === null ? null : +change.toFixed(4),
		uncounted: uncountedDays(series) || undefined,
		weeks: series.weekly.slice(-LINE_WEEKS),
		since: series.start,
		version: releases.at(-1)?.[1] ?? null,
		mainly
	};
}

function addUp(members: Member[], weeks: number): number[] {
	return Array.from({ length: weeks }, (_, i) =>
		sum(members.map(({ series }) => series.weekly.at(i - weeks) ?? null))
	);
}

/** `Array.at` counts from the end, but would wrap for a plugin younger than the chart */
const lastWeeks = ({ weekly }: DownloadSeries, count: number): Array<number | null> =>
	Array.from({ length: count }, (_, i) => weekly[weekly.length - count + i] ?? null);

export function buildBands(members: Member[]): Bands | null {
	const longest = Math.max(0, ...members.map(({ series }) => series.weekly.length));
	const spans = SPANS.filter((span, i) => i === 0 || longest > SPANS[i - 1]);
	const weeks = Math.min(longest, spans[spans.length - 1]);
	if (members.length < 2 || weeks < 4) return null;

	const lines = members.map((member) => ({
		...member,
		weeks: lastWeeks(member.series, weeks)
	}));
	const named = new Set(
		[...members]
			.sort(mostThisWeek)
			.slice(0, NAMED_COUNT)
			.map(({ id }) => id)
	);
	const shown: Bands['shown'] = {};
	for (const span of spans) {
		// The page's opening sentence names this week's leaders, so they always get a band of their own
		shown[span] = lines
			.map(({ id, weeks }) => ({ id, total: sum(weeks.slice(-span)) }))
			.filter(({ total }) => total > 0)
			.sort((a, b) => Number(named.has(b.id)) - Number(named.has(a.id)) || b.total - a.total)
			.slice(0, BAND_COUNT)
			.sort((a, b) => b.total - a.total)
			.map(({ id }) => id);
	}
	const colors = assignColors([...spans].reverse().map((span) => shown[span]!));
	return {
		weeks,
		plugins: lines.flatMap(({ id, name, weeks }) =>
			colors.has(id) ? [{ id, name, color: colors.get(id)!, weeks }] : []
		),
		shown,
		all: Array.from({ length: weeks }, (_, i) => sum(lines.map(({ weeks }) => weeks[i])))
	};
}

export function buildCard(subcategory: NamedSubcategory, members: Member[]): SubcategoryCard {
	const largest = [...members].sort(mostThisWeek).slice(0, STRIP_BANDS);
	const all = addUp(members, STRIP_WEEKS);
	return {
		id: subcategory.id,
		name: subcategory.name,
		description: subcategory.description,
		count: members.length,
		week: sum(members.map(weekOf)),
		strip: largest.map(({ name, series }) => ({
			name,
			weeks: lastWeeks(series, STRIP_WEEKS).map((v, i) =>
				all[i] ? +((v ?? 0) / all[i]).toFixed(3) : 0
			)
		}))
	};
}

/** Turns `[[plugin-id]]` into the plugin's name, which the page links */
export function readText(text: string, nameOf: (id: string) => string | undefined): Text {
	return text
		.split(/(\[\[[^\]]+\]\])/)
		.filter(Boolean)
		.map((part) => {
			const id = part.match(/^\[\[([^\]]+)\]\]$/)?.[1];
			if (!id) return part;
			const name = nameOf(id);
			if (!name) throw new Error(`Unknown plugin in a subcategory's text: ${id}`);
			return { id, name };
		});
}

/** Days after which a weekly note is too old to show */
const NOTE_DAYS = 28;

export function buildSubcategory(
	{ id, name, description, category }: NamedSubcategory,
	members: Member[],
	text: SubcategoryText | undefined,
	siblings: SubcategoryCard[],
	dataDate: string,
	jobs: Record<string, Job>,
	/** Empty for a plugin without current counts */
	memberOf: (id: string) => Member[],
	/** Also of plugins that left Obsidian or moved to another subcategory after a note named them */
	nameOf: (id: string) => string | undefined
): SubcategoryPageData {
	const byWeek = [...members].sort(mostThisWeek);
	const names = new Map(members.map((member) => [member.id, member.name]));
	const compared = members.flatMap(({ series }) => series.compared.week ?? []);
	const [now, before] = [
		sum(compared.map(({ value }) => value)),
		sum(compared.map(({ previous }) => previous))
	];
	const { opening, news } = findNews(byWeek, dataDate);
	const note =
		text?.note && toDay(dataDate) - toDay(text.note.end) < NOTE_DAYS
			? { end: text.note.end, text: readText(text.note.text, nameOf) }
			: null;

	const wanted =
		text?.jobs?.map((job) => {
			if (!jobs[job]) throw new Error(`Unknown job in the text of ${id}: ${job}`);
			return jobs[job];
		}) ?? [];
	const guests = [...new Set(wanted.flatMap(({ plugins }) => plugins))]
		.filter((id) => !names.has(id))
		.flatMap(memberOf);
	const known = new Set([...names.keys(), ...guests.map(({ id }) => id)]);

	return {
		category,
		subcategory: { id, name, description },
		dataDate,
		count: members.length,
		week: sum(members.map(weekOf)),
		change: before ? +(now / before - 1).toFixed(4) : null,
		opening,
		about: text?.about ?? null,
		note,
		bands: buildBands(members),
		news,
		choices: wanted
			// A plugin that left Obsidian leaves the choices too
			.map((choice) => ({
				...choice,
				plugins: choice.plugins.filter((id) => known.has(id))
			}))
			.filter(({ plugins }) => plugins.length),
		guests: guests.map(describePlugin),
		plugins: byWeek.map(describePlugin),
		siblings
	};
}
