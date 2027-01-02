import type { Inbox } from '../../src/lib/inbox/api';
import { createFloodLimit } from '../lib/flood.js';
import { addressOf, isJson, json, refuse } from '../lib/http.js';
import { isHash, mayRead, maySetUp, saveKey } from '../lib/inbox.js';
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

/** What visitors searched for, asked and sent, for the people who run the site */
export async function GET(request: Request) {
	if (isFlood(addressOf(request))) return refuse(429, 'Too many tries, so please wait ten minutes');
	try {
		if (!(await mayRead(request))) return refuse(401, 'Only the people who run Observatory can read this');
		const [searches, messages] = await Promise.all([readSearches(), readRequests()]);
		return json({ searches, messages } satisfies Inbox, PRIVATE);
	} catch (err) {
		return failed(err);
	}
}

/** Lets a browser with a link that still works use the key it made */
export async function POST(request: Request) {
	if (!isJson(request)) return refuse(415, 'Send JSON');
	if (isFlood(addressOf(request))) return refuse(429, 'Too many tries, so please wait ten minutes');
	const { setup, keyHash } = (await request.json().catch(() => null)) ?? {};
	if (!maySetUp(setup)) return refuse(401, 'This link has run out');
	if (!isHash(keyHash)) return refuse(400, 'Send the SHA-256 of a key');
	try {
		await saveKey(keyHash);
	} catch (err) {
		return failed(err);
	}
	return json({ saved: true }, { status: 201, ...PRIVATE });
}
