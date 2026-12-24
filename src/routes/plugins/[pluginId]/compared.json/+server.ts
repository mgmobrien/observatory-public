import { error, json } from '@sveltejs/kit';
import { loadPlugin } from '$lib/server/page-data';
import type { LongPlugin } from '$lib/next-plugins';
import type { RequestHandler } from './$types';

/** A plugin for the chart that compares plugins: one that someone adds, or a longer time range. */
export const GET: RequestHandler = async ({ params, fetch }) => {
	const { next, tracks } = await loadPlugin(fetch, params.pluginId);
	if (!next?.self || !tracks) throw error(404, `Not counted: ${params.pluginId}`);
	return json({ plugin: next.self, tracks } satisfies LongPlugin, {
		headers: { 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' }
	});
};
