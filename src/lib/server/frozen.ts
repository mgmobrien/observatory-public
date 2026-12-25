/**
 * The numbers behind a chart that someone froze on a day.
 *
 * The keeper (`keeper/`) saves the day's files, not the picture, so that a frozen chart can still
 * get another look, other colors or another highlight. It fetches them from the site itself, so
 * nothing but our own published files can be saved.
 */
import { error } from '@sveltejs/kit';
import { KEEPER } from './keeper';
import { neverKept } from './page-data';

type Fetch = typeof fetch;

/** Reads our data files as they were on that day. Today's are saved the first time they are asked for. */
export function fetchFrozen(day: string, today: string): Fetch {
	if (day > today) throw error(404, `There are no numbers for ${day} yet.`);
	return neverKept(async (input) => {
		const asked = new URLSearchParams({ day, path: decodeURIComponent(String(input)) });
		const response = await fetch(`${KEEPER}/api/frozen?${asked}`, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
		// A file that doesn't exist, which each page explains in its own words
		if (response?.ok || response?.status === 404) return response;
		if (response?.status === 409) throw error(404, `Nobody froze this chart on ${day}, so its numbers from that day were not kept.`);
		if (response?.status === 429) throw error(429, 'Too many charts were frozen today, so please try again tomorrow.');
		throw error(503, 'Frozen charts are not available right now, so please try again in a moment.');
	});
}
