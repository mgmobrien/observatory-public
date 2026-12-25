import { loadUnlisted } from '$lib/server/page-data';
import { unlistedMarkdown } from '$lib/unlisted';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = async ({ fetch }) =>
	new Response(unlistedMarkdown(await loadUnlisted(fetch)), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
