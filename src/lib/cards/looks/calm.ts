/** The calm arrangement: a chart as on our own pages, with its title above and one quiet line below */
import { FAINT, INK, MARK, NIGHT, SOFT, balance, fitTitle, readable, shorten, text, textWidth, wrap } from '../draw';
import type { Palette, Parts } from './look';

export const calmMargin = (width: number) => Math.round(Math.max(24, width * 0.032));

export function calmFrame(parts: Parts): string {
	const { card, width, height, titled, chart, unit, link, bare, frozen, dated, datedShort } = parts;
	const margin = calmMargin(width);
	const room = width - 2 * margin;
	const [large, small, least] = width >= 1100 ? [36, 23, 18] : width >= 800 ? [32, 21, 17] : [30, 21, 18];
	const drawn: string[] = [];
	let y = margin;
	if (titled) {
		const { size, lines } = fitTitle(readable(card.title), room, [
			[large, 1],
			[large - 3, 2]
		]);
		y += size * 0.8;
		for (const words of lines) {
			drawn.push(text(margin, y, words, { size, weight: 'Bold', spacing: -size * 0.018 }));
			y += size * 1.18;
		}
		const finding = readable(card.stat?.told ?? card.line);
		y += small * 1.35 - size * 1.18 + 4;
		for (const words of balance(finding, room, small, wrap(finding, room, small, 'Medium', 2), 'Medium')) {
			drawn.push(text(margin, y, words, { size: small, fill: SOFT }));
			y += small * 1.35;
		}
		y -= small * 0.55;
	}
	const head = link(drawn.join(''));
	const by = card.by ? shorten(`Chart by ${card.by}`, room * 0.6, least) : '';
	if (unit || by) {
		y += least * 1.15;
		y += titled ? 4 : 0;
	}
	const beside = room - (by ? textWidth(by, least) + 24 : 0);
	const counted =
		(unit ? text(margin, y, shorten(unit, beside, least), { size: least, fill: FAINT }) : '') +
		(by ? text(width - margin, y, by, { size: least, fill: SOFT, anchor: 'end' }) : '');
	const start = y + 20;
	const base = height - margin * 0.85;
	const free = room - textWidth('Observatory', least, 'Medium') - 50;
	// A chart that stays as it is says so in full where it can
	const date = frozen && textWidth(dated, least) <= free ? dated : shorten(datedShort, free, least);
	return (
		(bare ? '' : `<rect width="${width}" height="${height}" fill="${NIGHT}"/>`) +
		head +
		counted +
		chart({ x: 0, y: start, width, height: base - least - 16 - start }) +
		link(
			`<g transform="translate(${margin} ${base - least + 1}) scale(${least / 22})">${MARK}</g>` +
				text(margin + least * 1.3, base, 'Observatory', { size: least, fill: INK })
		) +
		text(width - margin, base, date, { size: least, fill: FAINT, anchor: 'end' })
	);
}

/** The colors of the panes on our pages in dark mode, in the order of LIGHT */
export const PANE: Palette = {
	page: '#121317',
	all: {
		'#090b14': '#121317',
		'#4a9ff5': '#338ced',
		'#f47a3c': '#e76624',
		'#0fc5a1': '#00a888',
		'#eaa312': '#d28e05',
		'#f0669f': '#e24d8b',
		'#2cc845': '#0aac23',
		'#a998ff': '#9887ef',
		'#f47677': '#eb6263',
		'#5b6072': '#3f3f46',
		'#71717b': '#a1a1aa',
		'#71717c': '#d4d4d8',
		'#71717d': '#71717a',
		'#2563ec': '#60a5fa',
		'#7c3aee': '#a78bfa',
		'#c4b5fe': '#5b21b6',
		'#fb923d': '#f97316',
		'#047858': '#34d399',
		// In light mode the sky keeps its own night around it
		'#09090c': '#121317'
	}
};
