import { redirect, type RequestEvent } from '@sveltejs/kit';
import { version } from '$app/environment';
import { cardFor } from '$lib/cards/pages';
import { SITE, chartPath, chartsOn, picturePath, readChoice } from '$lib/share';

const escape = (value: string) =>
	value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Serves a page under the address of one of its charts. It is the page itself, except for the title,
 * text, picture and address that chat apps and social networks read. The page scrolls to the chart
 * once it runs in a browser (src/lib/components/site/share/ShareButton.svelte).
 */
export async function openAtChart(
	{ fetch, url }: Pick<RequestEvent, 'fetch' | 'url'>,
	page: string,
	chart: string
): Promise<Response> {
	// With one slash in front, because a browser reads //name as the address of another site
	const path = encodeURI(page).replace(/^\/+/, '/');
	// An old or mistyped link still leads to the page
	if (!chartsOn(page).includes(chart)) throw redirect(307, path);
	const response = await fetch(path);
	if (!response.ok || response.redirected) throw redirect(307, path);

	const choice = readChoice(url.searchParams);
	const card = await cardFor(fetch, page, chart, choice);
	const tags: Record<string, string> = {
		'og:title': card.title,
		'og:description': card.line,
		'og:url': SITE + chartPath(path, chart, choice),
		'og:image': SITE + picturePath(path, chart, choice, version.slice(0, 8)),
		'og:image:alt': card.alt
	};
	const html = (await response.text()).replace(/<meta property="(og:[a-z:]+)" content="[^"]*"/g, (tag, name: string) =>
		tags[name] ? `<meta property="${name}" content="${escape(tags[name])}"` : tag
	);
	return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
