/** A plain laurel wreath with the award inside it, in one color. The background shows through. */
import { AWARD_LEAD } from '$lib/awards';
import { readable, shorten, wrap } from '$lib/cards/draw';
import { MARK, type Badge, type BadgeTheme } from './badge';
import { line, shapes, wide, type Run } from './words';

/** The part of the drawing that is shown, and how large */
const BOX = { x: 14, y: 14, width: 312, height: 268 };
const SHOWN = 0.9;
const CX = BOX.x + BOX.width / 2;
/** The ellipse that the stems follow */
const RING = { y: 148, rx: 127, ry: 118 };
/** How far the leaves reach inside it */
const LEAVES = 27;

const INK: Record<BadgeTheme, string> = { dark: '#ffffff', light: '#000000' };

const n = (value: number) => +value.toFixed(1);
/** The same leaves on every picture: the emblem is drawn once, as a seal would be */
function random(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Degrees from the bottom at which the stem starts to curve */
const STRAIGHT = 21;
/** side: -1 left, 1 right. turn: degrees from the bottom of the ellipse */
const onStem = (side: number, turn: number): { x: number; y: number; heading: number } => {
	// Near the cut end the stem leaves the ellipse and runs straight, so that the two cross
	const a = (Math.max(turn, STRAIGHT) * Math.PI) / 180;
	if (turn < STRAIGHT) {
		const start = onStem(side, STRAIGHT);
		const back = ((STRAIGHT - turn) * Math.PI * RING.rx) / 180;
		return {
			x: start.x - Math.cos(start.heading) * back,
			y: start.y - Math.sin(start.heading) * back,
			heading: start.heading
		};
	}
	return {
		x: CX + side * RING.rx * Math.sin(a),
		y: RING.y + RING.ry * Math.cos(a),
		heading: Math.atan2(-RING.ry * Math.sin(a), side * RING.rx * Math.cos(a))
	};
};

function leaf(x: number, y: number, angle: number, length: number, width: number, bend: number): string {
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const at = (u: number, v: number) => `${n(x + u * length * cos - v * sin)} ${n(y + u * length * sin + v * cos)}`;
	const tip = at(1, bend);
	// Fullest a little before the middle, then a long taper into a fine point
	const side = (w: number) => [at(0.16, w * 0.95), at(0.56, w * 1.5 - bend * 0.1)];
	const [there, back] = [side(width), side(-width)];
	return `M${at(0, 0)}C${there[0]} ${there[1]} ${tip}C${back[1]} ${back[0]} ${at(0, 0)}Z`;
}

function branch(side: number, seed: number): string {
	const next = random(seed);
	const jitter = (size: number) => (next() - 0.5) * 2 * size;
	const [from, to, pairs] = [20, 148, 10];
	const leaves: string[] = [];
	for (let i = 0; i < pairs; i++) {
		const along = i / (pairs - 1);
		// Small at the cut end, fullest below the middle, small again at the tip
		const size = 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, along * 0.86 + 0.16)) ** 0.8;
		for (const out of [1, -1]) {
			const turn = from + (to - from) * along + (out < 0 ? 5 : 0) + jitter(1.3);
			const p = onStem(side, turn);
			const spread = (out > 0 ? 0.58 : 0.64) - along * 0.12 + jitter(0.09);
			// Toward the outside of the ring on this branch
			const away = side * out;
			leaves.push(
				leaf(
					p.x,
					p.y,
					p.heading + away * spread,
					(out > 0 ? 40 : 35) * size * (1 + jitter(0.09)),
					5.6 * size * (1 + jitter(0.13)),
					-away * (3.4 + jitter(1.8))
				)
			);
		}
	}
	const end = onStem(side, to + 6);
	const last = leaf(end.x, end.y, end.heading + side * 0.04, 27, 4.6, -side * 2);
	// The stem is a thin wedge: thick where it was cut, nothing at the tip
	const edge = (sign: number) =>
		Array.from({ length: 25 }, (_, i) => {
			const p = onStem(side, -7 + ((to + 8 + 7) * i) / 24);
			const w = sign * (1.7 - 1.35 * (i / 24));
			return `${n(p.x - Math.sin(p.heading) * w)} ${n(p.y + Math.cos(p.heading) * w)}`;
		});
	return `M${[...edge(1), ...edge(-1).reverse()].join('L')}Z${last}${leaves.join('')}`;
}
const WREATH = `<path d="${branch(-1, 11)}${branch(1, 29)}"/>`;

/** Free width between the leaves at a height */
const roomAt = (y: number) => 2 * (RING.rx * Math.sqrt(Math.max(0, 1 - ((y - RING.y) / RING.ry) ** 2)) - LEAVES);

/** The words for the job, as large as fits between the leaves, in lines as even as they can be */
function fitJob(job: string): { size: number; lines: string[] } {
	const width = (words: string, size: number) => wide(size, [[words, true, '#000']]);
	for (const [size, most] of [
		[44, 1],
		[38, 1],
		[33, 1],
		[29, 2],
		[26, 2],
		[23, 2],
		[20, 3]
	]) {
		const room = roomAt(120);
		let best: string[] | undefined;
		for (let limit = room; limit > 50; limit -= 6) {
			const lines = wrap(job, limit, size, 'Bold', most);
			if (lines.join(' ') !== job || lines.some((words) => width(words, size) > room)) break;
			const widest = (all: string[]) => Math.max(...all.map((words) => width(words, size)));
			if (!best || (lines.length === best.length && widest(lines) < widest(best))) best = lines;
		}
		if (best) return { size, lines: best };
	}
	return { size: 18, lines: wrap(job, roomAt(120), 18, 'Bold', 3) };
}

export function drawLaurel({ month, award }: Badge, theme: BadgeTheme, color?: string): string {
	const ink = color ? `#${color}` : INK[theme];
	const { size, lines } = fitJob(readable(award.job));
	const step = size * 1.08;
	const middle = (y: number, size: number, runs: Run[]) => line(CX - wide(size, runs) / 2, y, size, runs);
	const [most, plugin] = [AWARD_LEAD.slice(0, 15), AWARD_LEAD.slice(16)];

	// The whole block sits in the middle of the free space, so a long job starts higher
	const block = 10 + 17 + 8 + size * 0.72 + step * (lines.length - 1) + 25 + 18 + 26;
	let y = 148 - block / 2 + 10;
	const words = [middle(y, 14, [[most, true, ink]])];
	words.push(middle((y += 17), 14, [[plugin, false, ink]]));
	y += 8 + size * 0.72;
	lines.forEach((words_, i) => words.push(middle(y + step * i, size, [[words_, true, ink]])));
	words.push(middle((y += step * (lines.length - 1) + 25), 14, [[month, true, ink]]));
	const name = shorten(readable(award.places[0].name), roomAt(y + 18), 13);
	words.push(middle((y += 18), 13, [[name, false, ink]]));

	y += 26;
	const site: Run[] = [['Observatory', true, ink]];
	const left = CX - (wide(14, site) + 21) / 2;
	const mark = `<g transform="translate(${n(left - 1)} ${n(y - 14)}) scale(.75)" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MARK}</g>`;
	words.push(line(left + 21, y, 14, site));

	const { x, y: top, width, height } = BOX;
	// The words are drawn where they stand, on a canvas that reaches past the part that is shown
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width * SHOWN)}" height="${Math.round(height * SHOWN)}" viewBox="${x} ${top} ${width} ${height}"><g fill="${ink}">${WREATH}</g>${mark}${shapes(words.join(''), x + width, top + height)}</svg>`;
}
