import { prepareRenderer } from '$lib/cards/resvg';
import { error } from '@sveltejs/kit';
import { isMonth, monthName } from '$lib/awards';
import { BADGE_LOOKS, badgeColor, type Badge, type BadgeLook, type BadgeTheme } from '$lib/badges/badge';
import { drawLaurel } from '$lib/badges/draw-laurel';
import { drawSlim } from '$lib/badges/draw-slim';
import { drawStars } from '$lib/badges/draw-stars';
import { loadAward } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

const DRAW: Record<BadgeLook, (badge: Badge, theme: BadgeTheme, color?: string) => string> = {
	laurel: drawLaurel,
	slim: drawSlim,
	stars: drawStars
};

/** A badge for a README, such as /badge/dataview/2026-11-bases-lists.svg. See docs/awards.md. */
export const GET: RequestHandler = async ({ params, url, fetch }) => {
	await prepareRenderer();
	const [month, field] = [params.name.slice(0, 7), params.name.slice(8)];
	if (!isMonth(month) || params.name[7] !== '-') throw error(404, `No such badge: ${params.name}`);
	const { award } = await loadAward(fetch, month, field);
	if (award.places[0].id !== params.pluginId) {
		throw error(404, `${params.pluginId} did not win ${award.name} in ${monthName(month)}`);
	}
	// An unknown choice gives the usual badge, because a broken picture in a README helps nobody
	const look = BADGE_LOOKS.find((look) => look === url.searchParams.get('look')) ?? 'stars';
	const theme = url.searchParams.get('theme') === 'light' ? 'light' : 'dark';
	const color = badgeColor(url.searchParams.get('color'));
	return new Response(DRAW[look]({ month: monthName(month), award }, theme, color), {
		headers: {
			'content-type': 'image/svg+xml; charset=utf-8',
			// The same as the link pictures: kept by the network until the next release
			'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
		}
	});
};
