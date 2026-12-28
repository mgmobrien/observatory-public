import type { Handle, HandleFetch } from '@sveltejs/kit';
import { building, dev } from '$app/environment';
import { slimStyles } from '$lib/server/page-styles';
import { errorForPrograms, isForPrograms } from '$lib/requests/agents';
import { compress } from '$lib/server/compress';

export const handle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;
	// SvelteKit strips __data.json from the address of its own data requests, and needs its own errors
	const forPrograms =
		event.request.method === 'GET' && !event.isDataRequest && isForPrograms(pathname);
	// No route takes this address, so there is no need to build the whole page that says so
	if (forPrograms && !event.route.id) return errorForPrograms(pathname, 404);

	const response = await resolve(event, { transformPageChunk: ({ html }) => slimStyles(html) });

	if (forPrograms && (response.status === 404 || response.status >= 500)) {
		const isJson = response.headers.get('content-type')?.includes('application/json');
		const body = isJson ? await response.json().catch(() => null) : null;
		return errorForPrograms(pathname, response.status, body?.message);
	}

	// Security headers are in vercel.json, because pages built ahead of time never get here

	// Edge caching for HTML pages
	// Don't override cache headers for immutable static assets (/_app/immutable/)
	const contentType = response.headers.get('content-type');
	const isHtmlPage = contentType?.includes('text/html');
	const isImmutableAsset = event.url.pathname.startsWith('/_app/immutable/');

	// A page that sets its own, such as one a visitor saved, knows better
	if (isHtmlPage && !isImmutableAsset && !response.headers.has('cache-control')) {
		// Pages only change with a deployment, which starts with an empty edge cache, so a
		// good page can be kept for a day. Errors are retried after a minute.
		const maxAge = response.status === 200 ? 86400 : 60;
		response.headers.set(
			'Cache-Control',
			`public, s-maxage=${maxAge}, max-age=0, stale-while-revalidate=86400`
		);
	}
	// For immutable assets, let SvelteKit/Vercel's default caching work
	// (they already have correct long-lived cache headers)

	// Pages built ahead of time are files, which the network compresses itself. For now only an
	// address with ?try=compressed gets this, until it is clear on the live site that the network
	// never hands a kept copy to someone who can't read its format.
	const packs = isHtmlPage && !building && !dev && event.url.searchParams.get('try') === 'compressed';
	return packs ? compress(event.request, response) : response;
};

/**
 * Only signed-in people can open a preview on Vercel, and that includes the data files that its
 * pages load from the site itself. SvelteKit doesn't pass cookies on for files, so without this
 * a preview gets Vercel's sign-in page instead of the data.
 */
export const handleFetch: HandleFetch = ({ event, request, fetch }) => {
	const cookie = event.request.headers.get('cookie');
	const isOwn = new URL(request.url).origin === event.url.origin;
	if (process.env.VERCEL_ENV === 'preview' && isOwn && cookie) {
		request.headers.set('cookie', cookie);
	}
	return fetch(request);
};
