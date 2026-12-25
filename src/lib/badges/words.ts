/** Lines of words in two weights and several colors, for the badges */
import { escapeXml } from '$lib/cards/draw';
import { outline, paintedRight } from '$lib/cards/outline';

export type Run = [words: string, bold: boolean, fill: string];

/** Runs in one text element, so that the space between two weights is a real space */
export const line = (x: number, y: number, size: number, runs: Run[]) =>
	`<text xml:space="preserve" x="${x}" y="${y}" font-size="${size}">${runs
		.map(
			([words, bold, fill]) =>
				`<tspan font-family="${bold ? 'Geist' : 'Geist Medium'}" font-weight="${bold ? 700 : 500}" fill="${fill}">${escapeXml(words)}</tspan>`
		)
		.join('')}</text>`;

export const wide = (size: number, runs: Run[]) => paintedRight(line(0, 20, size, runs));

/** Words as shapes, to put into a larger drawing */
export function shapes(words: string, width: number, height: number): string {
	const svg = outline(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${words}</svg>`
	);
	return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
}
