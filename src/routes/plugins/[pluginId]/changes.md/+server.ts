import { error } from '@sveltejs/kit';
import { changesMarkdown } from '$lib/changes';
import { loadChanges } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch }) => {
	const changes = await loadChanges(fetch, params.pluginId);
	if (!changes) throw error(404, `No release notes: ${params.pluginId}`);
	return new Response(changesMarkdown(changes), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
};
