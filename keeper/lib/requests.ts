import type { RequestMessage } from '../../src/lib/requests/api';
import { listFiles, saveFile } from './storage.js';

/** The site's form allows the same (`src/lib/requests/api.ts`) */
export const MAX_MESSAGE_LENGTH = 500;

const FOLDER = 'requests/';

/** The storage deletes each message itself, at the first midnight UTC after this many days */
const KEEP_DAYS = 90;

/**
 * Saves what someone asked for: the message, the day, and whether a person or an agent sent it.
 * Never add an address, a browser or anything else about the sender.
 */
export async function saveRequest({ message, from }: RequestMessage) {
	const date = new Date().toISOString().slice(0, 10);
	await saveFile(
		`${FOLDER}${date}/${crypto.randomUUID()}.json`,
		{ message, from, date },
		{
			keepDays: KEEP_DAYS
		}
	);
}

/** How many messages are kept from each day, from the names of the files alone */
export async function countRequests() {
	const counts: Record<string, number> = {};
	for (const path of (await listFiles(FOLDER)).sort()) {
		const day = path.slice(FOLDER.length).split('/')[0];
		counts[day] = (counts[day] ?? 0) + 1;
	}
	return counts;
}
