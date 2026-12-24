/**
 * Plugins that the category files leave out, written by the daily job:
 *
 *   static/observatory/departed-plugins.json       once in Obsidian's plugin list, now not
 *   static/observatory/uncategorized-plugins.json  in the list, but not classified yet
 *
 * Imports here are relative because the build scripts run outside Vite.
 */
import type { PluginHistory } from './utils/plugin-history';

/** Obsidian's own list of removed plugins, without new entries since April 2026. */
export const REMOVAL_LIST_URL =
	'https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins-removed.json';
/** Obsidian's announcement of automatic reviews, which take a plugin out when a release fails. */
export const AUTOMATIC_REVIEW_URL = 'https://obsidian.md/blog/future-of-plugins/';
export const AUTOMATIC_REVIEW_DATE = '2026-05-12';

/** Two in three absences that ended did so within four days, and 93% within this many. */
const MAY_RETURN_DAYS = 30;

/**
 * A public statement about a departure, quoted word for word. Kept in
 * src/lib/data/observatory-derived/departure-notes.json, which the daily job adds to.
 */
export interface DepartureNote {
	/**
	 * removed: Obsidian says it took the plugin out.
	 * warned: Obsidian told the maker that the plugin would be taken out unless something changed.
	 * retired: the maker says the plugin is retired, replaced or discontinued.
	 */
	kind: 'removed' | 'warned' | 'retired';
	/** staff: Obsidian's own team. reviewer: one of the community reviewers it names. */
	by: 'staff' | 'reviewer' | 'maker';
	/** Absent for text that carries no date, such as a repository's description */
	date?: string;
	quotes: string[];
	url: string;
}

/** An entry of departure-notes.json */
export interface StoredDepartureNote extends DepartureNote {
	plugin: string;
}

/** How many days before and after a plugin went missing a note can be about that departure */
const NOTE_WINDOW = { removed: [45, 60], warned: [100, 0], retired: [120, 60] } as const;

/** The note that says most about this departure. An older one may be about an earlier absence. */
export function pickNote(
	notes: StoredDepartureNote[],
	id: string,
	{ firstListed, missingSince }: Pick<Departure, 'firstListed' | 'missingSince'>
): DepartureNote | undefined {
	const kinds = Object.keys(NOTE_WINDOW);
	const [best] = notes
		.filter(({ plugin, kind, date }) => {
			if (plugin !== id) return false;
			if (!date) return true;
			const [before, after] = NOTE_WINDOW[kind];
			const days = daysBetween(date, missingSince);
			return date >= firstListed && days <= before && -days <= after;
		})
		.sort(
			(a, b) =>
				kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || (b.date ?? '').localeCompare(a.date ?? '')
		);
	if (!best) return undefined;
	const { kind, by, date, quotes, url } = best;
	return { kind, by, date, quotes, url };
}

export interface NoteText {
	/** The sentence around the link and the quotes: "{lead} {link}{when}: “…”" */
	lead: string;
	link: string;
	when: string;
	quotes: string;
	after?: string;
}

export function describeNote({ kind, by, date, quotes }: DepartureNote): NoteText {
	const who = {
		staff: 'Obsidian',
		reviewer: 'A community reviewer for Obsidian',
		maker: 'The maker'
	}[by];
	return {
		lead: {
			removed: `${who} explained the removal`,
			warned: `${who} had warned the maker`,
			retired: `${who} wrote`
		}[kind],
		link: 'on GitHub',
		when: date ? ` on ${formatDay(date)}` : '',
		quotes: quotes.map((quote) => `“${quote}”`).join(' and '),
		after:
			kind === 'warned' ? "We don't know whether that is why the plugin left the list." : undefined
	};
}

export interface Departure {
	firstListed: string;
	/** The last copy of Obsidian's list that had the plugin, and the first one after without it */
	lastListed: string;
	missingSince: string;
	/** From Obsidian's removal list, in its words. Never fill it with a guess. */
	reason?: string;
	/** The GitHub issue that Obsidian links to the removal */
	issue?: string;
	/** What Obsidian's reviewers or the maker wrote elsewhere, when the removal list has no reason */
	note?: DepartureNote;
	/** A plugin now listed from the same repository */
	successor?: { id: string; name: string };
}

export interface PluginRecord {
	name: string;
	author: string;
	description: string;
	repo?: string;
	category?: string;
	tags: string[];
	/** The last total Obsidian reported, or null if it never reported one */
	totalDownloads: number | null;
	history: PluginHistory;
}

export type DepartedPlugin = PluginRecord & Departure;
export type UncategorizedPlugin = PluginRecord & Pick<Departure, 'firstListed'>;

export interface PluginRecordsFile<T extends PluginRecord> {
	/** The day of the newest copy of Obsidian's plugin list */
	listDate: string;
	/** Every collection day, as in the plugin-history files */
	dates: string[];
	plugins: Record<string, T>;
}

export type DepartedPluginsFile = PluginRecordsFile<DepartedPlugin>;
export type UncategorizedPluginsFile = PluginRecordsFile<UncategorizedPlugin>;

/** One plugin per line, so the daily commit only touches the lines that changed. */
export function serializePluginRecords<T extends PluginRecord>({
	listDate,
	dates,
	plugins
}: PluginRecordsFile<T>) {
	const lines = Object.entries(plugins).map(
		([id, plugin]) => `${JSON.stringify(id)}:${JSON.stringify(plugin)}`
	);
	return `{"listDate":${JSON.stringify(listDate)},\n"dates":${JSON.stringify(dates)},\n"plugins":{\n${lines.join(',\n')}\n}}\n`;
}

export function formatDay(date: string): string {
	return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

function daysBetween(from: string, to: string): number {
	return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

export interface DepartureText {
	/** Follows the plugin's name. Softer while the plugin may well come back. */
	status:
		| "is no longer in Obsidian's plugin list"
		| "is currently missing from Obsidian's plugin list";
	when: string;
	/** Present when neither Obsidian nor the maker gave a reason that we know of */
	noReason?: string;
	/** Whether to explain Obsidian's automatic reviews, which began before this departure */
	mentionAutomaticReview: boolean;
}

/** The sentences about a departure, shared by the page and its Markdown version. */
export function describeDeparture(departure: Departure, listDate: string): DepartureText {
	const { lastListed, missingSince, reason, note } = departure;
	const gap = daysBetween(lastListed, missingSince);
	const missing =
		gap > 1 ? ` and was missing from the next copy we have, from ${formatDay(missingSince)}` : '';
	const settled = reason || (note && note.kind !== 'warned');
	const mayReturn = !settled && daysBetween(missingSince, listDate) <= MAY_RETURN_DAYS;
	return {
		status: mayReturn
			? "is currently missing from Obsidian's plugin list"
			: "is no longer in Obsidian's plugin list",
		when:
			`It was last in the list on ${formatDay(lastListed)}${missing}` +
			(mayReturn
				? ', but plugins often drop out for a few days and come back, so this may be temporary.'
				: '.'),
		noReason:
			reason || note
				? undefined
				: "We haven't found a published reason, and because plugins leave for many reasons, including at their author's request, this says nothing about the plugin's quality or safety.",
		mentionAutomaticReview: !reason && !note && missingSince >= AUTOMATIC_REVIEW_DATE
	};
}
