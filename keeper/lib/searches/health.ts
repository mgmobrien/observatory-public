import { listFiles } from '../storage.js';
import { NEW_SEARCHES, SEARCH_NOTES } from './index.js';

/** A search waits a week at most. Past this, a check has failed or never ran. */
const MAX_WAIT_DAYS = 8;

const dayOf = (path: string) => /\d{4}-\d\d-\d\d/.exec(path)?.[0];

/**
 * Whether the weekly check of searches works, from the names of the files alone. The check writes
 * its notes before it deletes what it read, so a day that still waits after them was not finished.
 * `lastCheck` stands still in a week without searches, which is why it never counts as a problem.
 */
export async function health(now = new Date()) {
	const [waiting, notes] = await Promise.all([listFiles(NEW_SEARCHES), listFiles(SEARCH_NOTES)]);
	const oldest = waiting.flatMap((path) => dayOf(path) ?? []).sort()[0];
	const days = oldest ? Math.floor((now.getTime() - Date.parse(oldest)) / 86_400_000) : 0;
	const problem =
		days > MAX_WAIT_DAYS ? `searches older than ${MAX_WAIT_DAYS} days wait for their check` : null;
	return { ok: !problem, problem, lastCheck: notes.flatMap((path) => dayOf(path) ?? []).sort().at(-1) ?? null };
}
