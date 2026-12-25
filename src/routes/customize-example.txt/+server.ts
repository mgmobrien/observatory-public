import example from '$lib/custom-pages/example.html?raw';

export const prerender = true;

/** The code of the example, for agents to start from. As text, because it only runs inside a custom page. */
export const GET = () => new Response(example, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
