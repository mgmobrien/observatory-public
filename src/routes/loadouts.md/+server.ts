import instructions from '$lib/loadouts/instructions.md?raw';

export const prerender = true;

/** What agents read to add someone's plugins, see docs/visitor-lines.md */
export const GET = () =>
	new Response(instructions, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
