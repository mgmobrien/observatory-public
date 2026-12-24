import { error, json } from '@sveltejs/kit';
import { MAX_QUERY_LENGTH } from '$lib/search/api';
import { answerSearch } from '$lib/server/search';
import type { RequestHandler } from './$types';

/**
 * The search box. It is a POST so that what people type stays out of the address, which the
 * host's request log records. Nothing here saves it: `/api/searches` does, once a search is done.
 */
export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = await request.json().catch(() => null);
	if (typeof body?.query !== 'string') throw error(400, 'Send JSON with a "query" string');
	const answer = await answerSearch(fetch, body.query.slice(0, MAX_QUERY_LENGTH));
	return json(answer, { headers: { 'Cache-Control': 'no-store' } });
};
