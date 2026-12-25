import instructions from '$lib/custom-pages/instructions.md?raw';
import saving from '$lib/custom-pages/instructions-saving.md?raw';
import { canSave } from '$lib/server/saved-pages';

export const prerender = true;

/** What agents read. How to save a page is only in it while people can. */
export const GET = () =>
	new Response(instructions.replace('<!-- saving -->\n\n', canSave() ? `${saving.trim()}\n\n` : ''), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
