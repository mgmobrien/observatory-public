import { redirect } from '@sveltejs/kit';
import { blockedMarkdown, blockedPlugins } from '$lib/blocked-plugins';
import { loadBlocked } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch }) => {
	const id = params.pluginId;
	const { page } = blockedPlugins.get(id)!;
	if (page) redirect(307, `/plugins/${page}.md`);

	return new Response(blockedMarkdown(id, (await loadBlocked(fetch))[id]), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
};
