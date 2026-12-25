import { loadTheme } from '$lib/server/page-data';
import { themeMarkdown } from '$lib/themes';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch, params }) =>
	new Response(themeMarkdown(await loadTheme(fetch, params.theme)), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
