import { error, json } from '@sveltejs/kit';
import { MAX_MESSAGE_LENGTH } from '$lib/requests/api';
import { findFacts } from '$lib/server/facts';
import type { RequestHandler } from './$types';

const MAX_SEARCHES = 5;

/**
 * What our own data says about a few searches. The Observatory agent answers questions from it, in
 * a program of its own that has the keys for that. A POST, so that no words reach the request log.
 */
export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = await request.json().catch(() => null);
	const searches: unknown[] = Array.isArray(body?.searches) ? body.searches : [];
	const words = searches.filter((search) => typeof search === 'string');
	if (!words.length || words.length !== searches.length || words.length > MAX_SEARCHES) {
		throw error(400, `Send JSON with "searches", a list of 1 to ${MAX_SEARCHES} strings`);
	}
	const facts = await findFacts(
		fetch,
		words.map((search) => search.slice(0, MAX_MESSAGE_LENGTH))
	);
	return json(facts, { headers: { 'Cache-Control': 'no-store' } });
};
