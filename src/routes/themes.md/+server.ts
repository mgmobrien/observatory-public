import { loadThemes } from '$lib/server/page-data';
import { themesMarkdown } from '$lib/themes';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = async ({ fetch }) =>
	new Response(themesMarkdown(await loadThemes(fetch, 'all-themes')), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
