import { browser } from '$app/environment';
import { pagePath } from '$lib/share';
import type { Reroute } from '@sveltejs/kit';

/**
 * In the browser, the address of a chart is the page that holds it. On the server, the route in
 * src/routes/[...page]/chart answers it, because many pages are files that are built ahead of time.
 */
export const reroute: Reroute = ({ url }) => {
	if (browser) return pagePath(url.pathname);
};
