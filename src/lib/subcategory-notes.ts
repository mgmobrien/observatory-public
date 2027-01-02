/**
 * The weekly note on a subcategory's page. An agent writes the words, and this file puts in the
 * numbers, so a note can't state one that the counts don't give.
 *
 * Imports here are relative because the scripts run outside Vite.
 */
import type { SubcategoryPageData } from './subcategory-page';

export interface NoteFacts {
	id: string;
	name: string;
	weekTo: string;
	downloads: number;
	count: number;
	news: string[];
	plugins: Array<{
		id: string;
		name: string;
		description: string;
		weeks: Array<number | null>;
		since: string;
		version: string | null;
	}>;
}

/** Below this, a week's changes say little about a whole subcategory */
const MIN_WEEK = 20_000;

/**
 * Whether enough happened for a note: another plugin took the lead, or several moved a lot. The
 * others keep the page's own news, which is enough for a quiet week.
 */
export const isEventful = ({ week, news }: SubcategoryPageData): boolean => {
	const count = (...kinds: string[]) => news.filter(({ kind }) => kinds.includes(kind)).length;
	return week >= MIN_WEEK && (count('lead') > 0 || count('climbing', 'falling') > 1);
};

/** Amounts in words, which would be numbers that nobody checked */
const AMOUNTS =
	/\b(half|halved|twice|double[ds]?|doubling|triple[ds]?|thrice|quarter|third|two|three|four|five|six|seven|eight|nine|ten|dozens?|hundreds?|thousands?|millions?|percent)\b/i;
const MAX_WORDS = 70;

/** Refuses a text with a number of its own, where `[[…]]` and `{{…}}` stand for names and counts */
export function refuseOwnNumbers(text: string, maxWords = MAX_WORDS) {
	const own = text.replace(/\[\[[^\]]*\]\]|\{\{[^}]*\}\}/g, ' ');
	const amount = own.match(/\d+/)?.[0] ?? own.match(AMOUNTS)?.[0];
	if (amount) throw new Error(`"${amount}" has to come from the counts, as a token in {{…}}`);
	if (own.split(/\s+/).filter(Boolean).length > maxWords) throw new Error(`more than ${maxWords} words`);
}

export function fillNote(
	note: string,
	{ plugins, week, count }: SubcategoryPageData,
	formatCount: (value: number) => string,
	formatDay: (date: string) => string
): string {
	refuseOwnNumbers(note);
	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	for (const [, id] of note.matchAll(/\[\[([^\]]*)\]\]/g)) {
		if (!byId.has(id)) throw new Error(`${id} is not one of its plugins`);
	}
	return note.replace(/\{\{([^}]*)\}\}/g, (_, key: string) => {
		if (key === 'week') return formatCount(week);
		if (key === 'count') return formatCount(count);
		const dot = key.lastIndexOf('.');
		const plugin = byId.get(key.slice(0, dot));
		if (!plugin) throw new Error(`{{${key}}} names none of its plugins`);
		const now = plugin.week;
		const before = plugin.weeks.at(-2) ?? null;
		const known = (value: number | null): number => {
			// A week with a missing day would make a change that never happened
			if (value === null || plugin.uncounted) throw new Error(`{{${key}}} is not known this week`);
			return value;
		};
		const changeSince = (earlier: number | null) => (earlier ? (now ?? 0) / earlier - 1 : Infinity);
		switch (key.slice(dot + 1)) {
			case 'week':
				return formatCount(known(now));
			case 'before':
				// `change` leaves out days missing from either week, so it tells when `before` lacks one
				if (plugin.change !== null && Math.abs(changeSince(before) - plugin.change) > 0.01) {
					throw new Error(`{{${key}}} lacks a day`);
				}
				return formatCount(known(before));
			case 'change':
				return `${Math.abs(Math.round(100 * known(plugin.change)))}%`;
			case 'share':
				return `${Math.round((100 * known(now)) / week)}%`;
			case 'since':
				return formatDay(plugin.since);
			default:
				throw new Error(`{{${key}}} is not a number this script knows`);
		}
	});
}
