/**
 * A chart for someone else's page: /embed<page>/chart/<chart> for an iframe, and the same with .png
 * for places that only take pictures. src/lib/embed/options.ts lists what the address can say.
 */
import { error, isHttpError } from '@sveltejs/kit';
import { drawEmbed } from '$lib/cards/embed';
import { cardFor } from '$lib/cards/pages';
import { prepareRenderer } from '$lib/cards/resvg';
import { renderSvg } from '$lib/cards/render';
import { lookOf, themeOf } from '$lib/cards/looks';
import { creditOf } from '$lib/chart-credits';
import { embedDocument } from '$lib/embed/document';
import { SIZES, readOptions } from '$lib/embed/options';
import { fetchFrozen } from '$lib/server/frozen';
import { loadDates } from '$lib/server/page-data';
import { SITE, chartPath, readChartPath, readChoice } from '$lib/share';
import type { RequestHandler } from './$types';

/**
 * Any page may show it. That is said by leaving out frame-ancestors, because even "*" would shut out
 * Obsidian, whose notes live at app://obsidian.md. It can load only our own fonts, and can't be made to send anything.
 */
const POLICY =
	"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'";
/** In a frame there is no way to our error page, so a problem is said in a line, with a way out */
const problem = (status: number, message: string) =>
	new Response(
		`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Observatory</title><style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-content:center;padding:1.5rem;box-sizing:border-box;text-align:center;font:15px/1.5 system-ui,sans-serif}</style><p>${message.replace(/&/g, '&amp;').replace(/</g, '&lt;')} <a href="${SITE}" target="_blank" rel="noopener">See it on Observatory</a></p></html>`,
		{
			status,
			headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': POLICY }
		}
	);

export const GET: RequestHandler = async ({ params, url, fetch }) => {
	const isPicture = params.path.endsWith('.png');
	const asked = readChartPath(`/${isPicture ? params.path.slice(0, -4) : params.path}`);
	try {
		if (!asked) throw error(404, 'There is no such chart.');
		const { page, chart } = asked;
		const choice = readChoice(url.searchParams);
		const options = readOptions(url.searchParams);
		const dates = loadDates();
		const today = dates[dates.length - 1];
		const day = options.on || today;
		const load = options.on ? fetchFrozen(day, today) : fetch;
		const drawn = await cardFor(
			load,
			page,
			chart,
			choice,
			options.on ? dates.filter((date) => date <= day) : dates
		);
		const card = { ...drawn, by: creditOf(page, chart)?.name };

		if (isPicture) {
			await prepareRenderer();
			const theme = themeOf(lookOf(options.look), options.theme === 'light' ? 'light' : 'dark');
			const { svg } = drawEmbed(card, SIZES[options.shape].picture, theme, options, day);
			return new Response(new Uint8Array(renderSvg(svg, SIZES[options.shape].picture[0] * 1.5)), {
				headers: {
					'content-type': 'image/png',
					'access-control-allow-origin': '*',
					'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
				}
			});
		}
		// Says where a visitor came from, because a frame hides the page around it from us
		const link = SITE + chartPath(page, chart, choice);
		const html = embedDocument(card, options, day, `${link}${link.includes('?') ? '&' : '?'}ref=embed`);
		return new Response(html, {
			headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': POLICY }
		});
	} catch (err) {
		if (!isHttpError(err)) throw err;
		return isPicture
			? new Response(err.body.message, { status: err.status })
			: problem(err.status, err.status === 404 && /^(Plugin|No such|Category|Maker)/.test(err.body.message) ? 'This chart is no longer available.' : err.body.message);
	}
};
