/** Turns a drawing into a PNG. Only the server's /og addresses use it. */
import { Resvg } from '@resvg/resvg-js';
import type { ShareChoice } from '$lib/share';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WIDTH, drawCard, type Card } from './draw';
import encoded from './fonts/fonts.json';
import { cardFor } from './pages';

let fontFiles: string[] | undefined;

/**
 * The renderer reads fonts from files, and the server has none of its own. They travel inside the
 * code, so that no build step can leave them behind, and are written out once per server.
 */
function fonts(): string[] {
	if (fontFiles) return fontFiles;
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
	fontFiles = Object.entries(encoded).map(([name, font]) => {
		const file = path.join(folder, `${name}.ttf`);
		fs.writeFileSync(file, Buffer.from(font, 'base64'));
		return file;
	});
	return fontFiles;
}

export const renderCard = (card: Card): Buffer => renderSvg(drawCard(card), WIDTH);

export function renderSvg(svg: string, width: number): Buffer {
	return new Resvg(svg, {
		fitTo: { mode: 'width', value: width },
		font: {
			loadSystemFonts: false,
			fontFiles: fonts(),
			defaultFontFamily: 'Geist'
		}
	})
		.render()
		.asPng();
}

export async function respondWithPicture(
	fetch: typeof globalThis.fetch,
	page: string,
	chart?: string,
	choice?: ShareChoice
): Promise<Response> {
	const picture = renderCard(await cardFor(fetch, page, chart, choice));
	return new Response(new Uint8Array(picture), {
		headers: {
			'content-type': 'image/png',
			// The network keeps it until the next release, which starts with an empty cache
			'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
		}
	});
}
