import { createFloodLimit } from '../lib/flood.js';
import { addressOf, json, refuse } from '../lib/http.js';
import { mayRead } from '../lib/inbox.js';
import { readRequests } from '../lib/requests.js';
import { readSearches } from '../lib/searches/index.js';

const isFlood = createFloodLimit(30);

/** No browser or server on the way may keep a copy */
const PRIVATE = { headers: { 'Cache-Control': 'private, no-store' } };

/** An error's message can quote what a visitor wrote, so only its name may reach the log */
function failed(err: unknown) {
	console.error('The inbox failed:', err instanceof Error ? err.name : 'unknown error');
	return refuse(503, 'The inbox is not available right now');
}

/**
 * What visitors searched for, asked and sent, newest day first. Only our own computer reads it
 * (scripts/inbox/save.py), and no page shows it.
 */
export async function GET(request: Request) {
	if (isFlood(addressOf(request))) return refuse(429, 'Too many tries, so please wait ten minutes');
	try {
		if (!mayRead(request)) return refuse(401, 'Only the people who run Observatory can read this');
		const [searches, messages] = await Promise.all([readSearches(), readRequests()]);
		return json({ searches, messages }, PRIVATE);
	} catch (err) {
		return failed(err);
	}
}
