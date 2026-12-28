/** Turns a drawing into a PNG. Only the server's /og addresses use it. */
import { open, prepareRenderer } from './resvg';
import type { ShareChoice } from '$lib/share';
import { WIDTH, drawCard, type Card } from './draw';
import { cardFor } from './pages';

export const renderCard = (card: Card): Buffer => renderSvg(drawCard(card), WIDTH);

export function renderSvg(svg: string, width: number): Buffer {
	return Buffer.from(open(svg, { fitTo: { mode: 'width', value: width } }).render()
		.asPng());
}

export async function respondWithPicture(
	fetch: typeof globalThis.fetch,
	page: string,
	chart?: string,
	choice?: ShareChoice
): Promise<Response> {
	await prepareRenderer();
	const picture = renderCard(await cardFor(fetch, page, chart, choice));
	return new Response(new Uint8Array(picture), {
		headers: {
			'content-type': 'image/png',
			// The network keeps it until the next release, which starts with an empty cache
			'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
		}
	});
}
