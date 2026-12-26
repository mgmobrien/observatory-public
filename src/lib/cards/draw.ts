/**
 * The pieces of a link picture: text that is measured before it is placed, the night sky behind
 * everything, and the frame with the name of the site, a title and a finding.
 *
 * A picture is 1200 by 630, but most people see it 400 to 500 pixels wide in a chat. So nothing is
 * smaller than 22 pixels here, and there are few words.
 */
import widths from './fonts/widths.json';
import { DOME } from '../dome';

export const WIDTH = 1200;
export const HEIGHT = 630;
export const MARGIN = 56;

export const INK = '#fafafa';
export const SOFT = '#c3c8d6';
export const FAINT = '#8a90a2';
/** Behind the chart, for outlines that set marks apart */
export const NIGHT = '#090b14';
export const GREEN = '#10b981';
export const ORANGE = '#f97316';
/** Line colors on a dark background, in the order of src/lib/downloads/colors.ts */
export const COLORS = ['#4a9ff5', '#f47a3c', '#0fc5a1', '#eaa312', '#f0669f', '#2cc845', '#a998ff', '#f47677'];
export const colorOf = (index: number) => COLORS[index % COLORS.length];

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

type Weight = 'Medium' | 'Bold';

export const escapeXml = (value: string) =>
	value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		// A control character would make the whole drawing invalid
		.replace(/[\u0000-\u001f\ufffe\uffff]/g, ' ');

/** Leaves out letters that the fonts don't have, such as emoji, because they would show as boxes */
export const readable = (value: string) =>
	[...value.normalize('NFC')]
		.filter((letter) => letter in widths.Bold)
		.join('')
		.replace(/\s+/g, ' ')
		.trim();

export function textWidth(value: string, size: number, weight: Weight = 'Medium', spacing = 0): number {
	const table = widths[weight] as Record<string, number>;
	let sum = 0;
	for (const letter of value) sum += (table[letter] ?? 0.6) * size + spacing;
	return sum;
}

interface TextStyle {
	size: number;
	weight?: Weight;
	fill?: string;
	anchor?: 'start' | 'middle' | 'end';
	/** Between letters, in pixels. Large type looks better a little tighter. */
	spacing?: number;
	/** Set for a name on a chart, so that lines don't run through its letters */
	halo?: boolean;
	opacity?: number;
}

export function text(x: number, y: number, value: string, style: TextStyle): string {
	const { size, weight = 'Medium', fill = INK, anchor = 'start', spacing = 0, halo, opacity } = style;
	const attributes = [
		`x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}"`,
		weight === 'Bold' ? 'font-family="Geist" font-weight="700"' : 'font-family="Geist Medium" font-weight="500"',
		anchor === 'start' ? '' : `text-anchor="${anchor}"`,
		spacing ? `letter-spacing="${spacing.toFixed(2)}"` : '',
		opacity === undefined ? '' : `opacity="${opacity}"`
	].join(' ');
	const words = escapeXml(value);
	// Drawn twice, because not every renderer puts the outline behind the letters
	const outline = halo
		? `<text ${attributes} stroke="${NIGHT}" stroke-width="7" stroke-linejoin="round" stroke-opacity="0.85">${words}</text>`
		: '';
	return `${outline}<text ${attributes}>${words}</text>`;
}

/** Cuts a text to a width, at a word if one ends near there */
export function shorten(value: string, width: number, size: number, weight: Weight = 'Medium'): string {
	if (textWidth(value, size, weight) <= width) return value;
	let end = value.length;
	while (end > 1 && textWidth(`${value.slice(0, end)}…`, size, weight) > width) end--;
	const space = value.lastIndexOf(' ', end);
	return `${value.slice(0, space > end * 0.7 ? space : end).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Lines that fit the width, the last one shortened when there are more words than room */
export function wrap(value: string, width: number, size: number, weight: Weight, most: number): string[] {
	const lines: string[] = [];
	let line = '';
	const words = value.split(' ');
	for (let i = 0; i < words.length; i++) {
		const next = line ? `${line} ${words[i]}` : words[i];
		if (!line || textWidth(next, size, weight) <= width) {
			line = next;
			continue;
		}
		if (lines.length === most - 1) {
			// A sentence that ends early says more than one that breaks off
			const whole = weight === 'Medium' && value.replace(/(, (and|but|while) [^,.]*|(?<=\.) [^.]*)\.?$/, '');
			if (whole && whole !== value && whole.length > value.length * 0.45)
				return wrap(`${whole.replace(/\.$/, '')}${/[.]$/.test(value) || whole.endsWith('.') ? '.' : ''}`, width, size, weight, most);
			line = [line, ...words.slice(i)].join(' ');
			break;
		}
		lines.push(line);
		line = words[i];
	}
	return [...lines, shorten(line, width, size, weight)];
}

/** The same number of lines in the least width, so that no word is left alone on the last line */
export function balance(value: string, width: number, size: number, lines: string[], weight: Weight = 'Bold'): string[] {
	let best = lines;
	for (let narrow = width * 0.96; lines.length > 1 && narrow > width / 2; narrow *= 0.96) {
		const next = wrap(value, narrow, size, weight, lines.length);
		if (next.join(' ') !== value || next.some((line) => textWidth(line, size, weight) > narrow)) break;
		best = next;
	}
	return best;
}

/** The largest of the sizes at which the text needs no more than its number of lines */
export function fitTitle(
	value: string,
	width: number,
	sizes: Array<[size: number, lines: number]>
): { size: number; lines: string[] } {
	for (const [size, most] of sizes) {
		const lines = wrap(value, width, size, 'Bold', most);
		if (lines.join(' ') === value && lines.every((line) => textWidth(line, size, 'Bold') <= width))
			return { size, lines: balance(value, width, size, lines) };
	}
	const [size, most] = sizes[sizes.length - 1];
	return { size, lines: wrap(value, width, size, 'Bold', most) };
}

/** Always the same numbers for the same words, so that a picture doesn't change between visits */
function random(seed: string): () => number {
	let state = 2166136261;
	for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function sky(seed: string, glow: string, stars: number): string {
	const next = random(seed);
	const dots = Array.from({ length: stars }, () => {
		const [x, y, size] = [next() * WIDTH, next() ** 1.4 * HEIGHT, next()];
		const radius = size > 0.96 ? 2 : size > 0.8 ? 1.4 : 0.9;
		return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${radius}" opacity="${(0.15 + 0.5 * next() ** 2).toFixed(2)}"/>`;
	}).join('');
	const lean = 700 + next() * 400;
	return `<defs>
<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07080f"/><stop offset="1" stop-color="#0e1424"/></linearGradient>
<radialGradient id="aurora" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${lean.toFixed(0)} 660) scale(900 460)"><stop offset="0" stop-color="${glow}" stop-opacity="0.34"/><stop offset="0.55" stop-color="${glow}" stop-opacity="0.09"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#night)"/>
<g fill="#fff">${dots}</g>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#aurora)"/>`;
}

/** The site's mark, as in its header. Every picture and embed takes it from here. */
export const MARK = `<g fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${DOME.map((d) => `<path d="${d}"/>`).join('')}</g>`;

export interface Card {
	/** Decides where the stars are */
	seed: string;
	title: string;
	/** Used in place of the title where the chart can't do what the title says */
	still?: string;
	/** One line under the title that says what the chart shows, or the finding */
	line: string;
	/** A number worth the most room, at the right */
	stat?: {
		value: string;
		label: string;
		/** The number and the finding as one sentence, where there is no room to show the number large */
		told: string;
	};
	/** What a calm chart counts, where that differs from `corner` */
	unit?: string;
	/** Beside the name of the site, such as the day the numbers run through */
	corner?: string;
	/** The main color of the chart, which lights the sky */
	glow?: string;
	stars?: number;
	/** Draws the chart below the words. The box reaches from edge to edge. */
	chart?: (box: Box) => string;
	/** Drawn behind the words */
	behind?: string;
	/** Who made the chart, when someone outside sent it in */
	by?: string;
	/** What the picture shows, for people who can't see it */
	alt: string;
}

const BRAND_BASE = 74;

export function drawCard(card: Card): string {
	const { seed, stat, corner, glow = GREEN, stars = 170, chart } = card;
	const [title, line] = [readable(card.title), readable(card.line)];
	const parts = [sky(seed, glow, stars), card.behind ?? ''];

	parts.push(
		`<g transform="translate(${MARGIN} 46) scale(1.42)">${MARK}</g>`,
		text(MARGIN + 46, BRAND_BASE, 'Observatory', {
			size: 29,
			weight: 'Bold',
			spacing: -0.4
		})
	);
	if (corner)
		parts.push(
			text(WIDTH - MARGIN, BRAND_BASE, corner, {
				size: 25,
				fill: FAINT,
				anchor: 'end'
			})
		);

	const statWidth = stat ? Math.max(textWidth(stat.value, 88, 'Bold', -3), textWidth(stat.label, 27)) + 44 : 0;
	const room = WIDTH - 2 * MARGIN - statWidth;
	// Without a chart the words have the whole picture
	const sizes: Array<[number, number]> = chart
		? [
				[84, 1],
				[72, 1],
				[62, 1],
				[56, 2],
				[48, 2]
			]
		: [
				[96, 2],
				[84, 3],
				[72, 3],
				[62, 4]
			];
	const { size, lines } = fitTitle(title, room, sizes);
	let y = (chart ? BRAND_BASE + 28 : 124) + size * 0.86;
	for (const words of lines) {
		parts.push(
			text(MARGIN - size * 0.05, y, words, {
				size,
				weight: 'Bold',
				spacing: -size * 0.026
			})
		);
		y += size * 1.04;
	}
	y += 46 - size * 1.04;
	// A long finding gets a little smaller before it gets cut
	const small = !chart ? 38 : ([31, 28, 26].find((size) => textWidth(line, size) <= room) ?? 26);
	if (!chart) y += 24;
	for (const words of wrap(line, room, small, 'Medium', chart ? 2 : 3)) {
		parts.push(text(MARGIN, y, words, { size: small, fill: SOFT }));
		y += small * 1.3;
	}
	if (stat) {
		const top = BRAND_BASE + 28 + 88 * 0.86;
		parts.push(
			text(WIDTH - MARGIN, top, stat.value, {
				size: 88,
				weight: 'Bold',
				fill: glow,
				anchor: 'end',
				spacing: -3
			}),
			text(WIDTH - MARGIN, top + 44, stat.label, {
				size: 27,
				fill: SOFT,
				anchor: 'end'
			})
		);
	}
	if (chart) {
		const top = Math.max(y - small * 1.3 + 26, stat ? BRAND_BASE + 190 : 0);
		parts.push(chart({ x: 0, y: top, width: WIDTH, height: HEIGHT - top }));
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${parts.join('\n')}</svg>`;
}
