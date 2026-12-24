import { error } from '@sveltejs/kit';
import { pluginMarkdown } from '$lib/agent-files';
import { redirectNameOr404 } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch, url }) => {
	const response = await fetch(`/observatory/plugins/${encodeURIComponent(params.pluginId)}.json`);
	if (response.status === 404) return redirectNameOr404(fetch, params.pluginId, '.md', url.search);
	if (!response.ok) throw error(500, 'Failed to load plugin data');

	return new Response(pluginMarkdown(await response.json()), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
};
