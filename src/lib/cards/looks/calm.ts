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
		// Some findings already say the large number
		const finding = readable(card.stat && !card.line.includes(card.stat.value) ? `${card.stat.value} ${card.stat.label}. ${card.line}` : card.line);
		y += small * 1.35 - size * 1.18 + 4;
		for (const words of balance(finding, room, small, wrap(finding, room, small, 'Medium', 2), 'Medium')) {
			drawn.push(text(margin, y, words, { size: small, fill: SOFT }));
			y += small * 1.35;
		}
		y -= small * 0.55;
	}
	const head = link(drawn.join(''));
	if (unit) {
		y += least * 1.15;
		y += titled ? 4 : 0;
	}
	const counted = unit ? text(margin, y, shorten(unit, room, least), { size: least, fill: FAINT }) : '';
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

/** The colors of the panes on our pages */
export const PANE: Palette = { page: '#121317', all: { '#090b14': '#121317' } };
