import { error, json } from '@sveltejs/kit';
import { listPlugins } from '$lib/server/plugin-list';
import type { RequestHandler } from './$types';

/**
 * The plugin list for a search typed on /plugins. It is a POST so that the words stay out of the
 * address, which the host's request log records.
 */
export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = await request.json().catch(() => null);
	if (typeof body?.filters !== 'string' || body.filters.length > 1000) {
		throw error(400, 'Send JSON with a "filters" string');
	}
	const list = await listPlugins(fetch, new URLSearchParams(body.filters));
	return json(list, { headers: { 'Cache-Control': 'no-store' } });
};
