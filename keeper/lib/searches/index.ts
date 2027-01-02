import { listFiles, readIfWhole, updateFile } from '../storage.js';
import { looksPrivate } from './private.js';

/** Not yet checked for anything private. The storage deletes these if the weekly check never runs. */
export const NEW_SEARCHES = 'searches/new/';
const KEEP_UNCHECKED_DAYS = 30;

/** Checked, and kept */
export const KEPT_SEARCHES = 'searches/kept/';

/** What people wanted, in our own words */
export const SEARCH_NOTES = 'searches/notes/';

/** An answer and what someone did with it, as the search box sends it (`src/lib/search/api.ts`) */
export interface AnswerUse {
	/** Empty when we had nothing that helps */
	text: string;
	links: string[];
	pressed: string[];
	next?: 'asked' | 'feedback' | 'closed';
}

export interface SavedSearch {
	query: string;
	date: string;
	/** Whether we found anything that fits */
	found: boolean;
	/** Only when the Observatory agent was asked */
	answer?: AnswerUse;
}

/** More than any normal day brings, so that a flood can't make the check fail */
const MAX_PER_DAY = 1000;

/** In alphabetical order, so that the order doesn't show which searches belong together */
export function sortSearches(searches: SavedSearch[]) {
	return [...searches].sort(
		(a, b) => a.date.localeCompare(b.date) || a.query.localeCompare(b.query)
	);
}

/**
 * Saves the words of one search, the day, whether we found anything, and what the Observatory agent
 * answered. Never add an address, a
 * browser, or anything else that says who searched or which searches belong together.
 *
 * Each day is one file. The storage notes when a file was written, so with one file for each
 * search, two that were saved seconds apart would show that one person made both.
 */
export async function saveSearch(query: string, found: boolean, answer?: AnswerUse) {
	if (looksPrivate(query)) return;
	const date = new Date().toISOString().slice(0, 10);
	await updateFile<SavedSearch[]>(
		`${NEW_SEARCHES}${date}.json`,
		(searches) =>
			sortSearches([...(searches ?? []), { query, date, found, answer }]).slice(0, MAX_PER_DAY),
		{ keepDays: KEEP_UNCHECKED_DAYS }
	);
}

/** A day each, or a week each once checked, so about a year. More would not fit in one reply. */
const MAX_FILES = 60;

/** The latest searches with their answers, newest day first */
export async function readSearches() {
	const paths = (await Promise.all([NEW_SEARCHES, KEPT_SEARCHES].map(listFiles))).flat();
	const dayOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);
	const latest = paths.sort((a, b) => dayOf(b).localeCompare(dayOf(a))).slice(0, MAX_FILES);
	const files = await Promise.all(latest.map((path) => readIfWhole<SavedSearch[]>(path)));
	return files
		.flatMap((searches) => (Array.isArray(searches) ? searches : []))
		.sort((a, b) => b.date.localeCompare(a.date) || a.query.localeCompare(b.query));
}
