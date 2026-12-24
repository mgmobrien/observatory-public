import { makerMarkdown } from '$lib/makers';
import { loadMaker } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch }) =>
	new Response(makerMarkdown(await loadMaker(fetch, params.login, '.md')), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
