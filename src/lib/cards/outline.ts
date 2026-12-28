/**
 * Turns the words of a drawing into shapes. An SVG inside someone else's page can't load our fonts,
 * so without this its words would show in whatever font the reader has, at another width.
 */
import { Resvg } from '@resvg/resvg-js';
import { fontFiles } from './font-files';

const open = (svg: string) =>
	new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: fontFiles(), defaultFontFamily: 'Geist' } });

/** The same path in steps from point to point, which takes half the room of whole coordinates */
function relative(path: string): string {
	let out = '';
	let last = '';
	let [x, y, startX, startY] = [0, 0, 0, 0];
	for (const [, letter, rest] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
		if (letter === 'Z') {
			out += 'z';
			last = 'z';
			[x, y] = [startX, startY];
			continue;
		}
		// Whole hundredths, so that rounding doesn't add up along a letter
		const points = rest.trim().split(/[\s,]+/).map((value) => Math.round(+value * 100));
		const steps = points.map((value, i) => value - (i % 2 ? y : x));
		const name = letter.toLowerCase();
		const values = steps.map((step) => String(step / 100).replace(/^(-?)0\./, '$1.'));
		out += (name === last && name !== 'm' ? ' ' : name) + values.join(' ');
		last = name;
		[x, y] = points.slice(-2);
		if (letter === 'M') [startX, startY] = [x, y];
	}
	return out.replace(/ -/g, '-');
}

/** The same drawing with paths in place of text. It loses any <style> and animation. */
export const outline = (svg: string): string =>
	open(svg)
		.toString()
		// Two decimals are plenty for a small picture, and make the file a third smaller
		.replace(/-?\d+\.\d{3,}/g, (value) => String(+(+value).toFixed(2)))
		.replace(/ d="([^"]+)"/g, (whole, path) => (/[^MLQCZ\d\s.,-]/.test(path) ? whole : ` d="${relative(path)}"`))
		.replace(/ stroke="none"/g, '')
		.replace(/\n\s*/g, '');

/** How far the drawn letters reach, which a table of letter widths misses by a few pixels */
export function paintedRight(words: string): number {
	const box = open(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="40">${words}</svg>`).getBBox();
	return box ? box.x + box.width : 0;
}
