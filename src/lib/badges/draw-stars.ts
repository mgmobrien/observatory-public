/**
 * The first large badge. No longer offered, but READMEs may have it. It is drawn after the glass plates that astronomers photographed the sky on: every plugin of
 * the field is a star, and the one that is marked won. The light one is a negative, as the plates were.
 */
import { readable, shorten, text, textWidth, wrap } from '$lib/cards/draw';
import { outline } from '$lib/cards/outline';
import { MARK, type Badge, type BadgeTheme } from './badge';
import { arrangeStars, type Star } from './stars';

const WIDTH = 440;
const HEIGHT = 224;
const PLATE = { width: 186, height: HEIGHT, big: 9, small: 0.6, ring: 22 };
const LEFT = PLATE.width + 20;
const ROOM = WIDTH - LEFT - 16;

const THEMES = {
	dark: {
		card: ['#0b0e1a', '#10172a'],
		plate: ['#141d38', '#05070f'],
		edge: '#39415c',
		line: '#2a3249',
		ink: '#fafafa',
		soft: '#c3c8d6',
		faint: '#a3aabd',
		star: '#e4ebff',
		winner: '#fffaf0',
		glow: '#ffd58a',
		glowing: 0.75,
		mark: '#ffb84d'
	},
	light: {
		card: ['#fbf9f3', '#f6f2e8'],
		plate: ['#efeadc', '#d9d2bf'],
		edge: '#b9b09a',
		line: '#cbc3ae',
		ink: '#1c1a17',
		soft: '#4a463d',
		faint: '#625d51',
		star: '#1f1d22',
		winner: '#0c0b10',
		glow: '#2b2833',
		glowing: 0.5,
		mark: '#c2321c'
	}
};

const SIGNED = 15;
const LEAD = { size: 16, line: 19 };
/** Size and number of lines for the job, largest first */
const SIZES: Array<[size: number, lines: number]> = [
	[34, 1],
	[31, 1],
	[28, 1],
	[26, 2],
	[24, 2],
	[22, 2]
];

function outlineWords(words: string): string {
	const svg = outline(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${words}</svg>`
	);
	return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
}

const n = (value: number) => String(+value.toFixed(1));

function fitJob(job: string) {
	for (const [size, most] of SIZES) {
		const lines = wrap(job, ROOM, size, 'Bold', most);
		if (lines.join(' ') === job && lines.every((line) => textWidth(line, size, 'Bold') <= ROOM))
			return { size, lines };
	}
	const [size, most] = SIZES[SIZES.length - 1];
	return { size, lines: wrap(job, ROOM, size, 'Bold', most) };
}

/** The line that leads from the winner to the words: up at 45 degrees, then across */
function pointer(winner: Star, y: number) {
	const x = Math.min(winner.x + (winner.y - y), PLATE.width - 14);
	const angle = Math.atan2(y - winner.y, x - winner.x);
	return {
		from: [winner.x + PLATE.ring * Math.cos(angle), winner.y + PLATE.ring * Math.sin(angle)],
		bend: [x, y]
	};
}

function fromPointer(x: number, y: number, winner: Star, lineY: number): number {
	const [bendX, bendY] = pointer(winner, lineY).bend;
	const [dx, dy] = [bendX - winner.x, bendY - winner.y];
	const along = ((x - winner.x) * dx + (y - winner.y) * dy) / (dx ** 2 + dy ** 2);
	const at = Math.max(0, Math.min(1, along));
	const slope = Math.hypot(x - winner.x - at * dx, y - winner.y - at * dy);
	return x > bendX ? Math.min(slope, Math.abs(y - bendY)) : slope;
}

export function drawStars({ month, award }: Badge, theme: BadgeTheme): string {
	const c = THEMES[theme];
	const name = readable(award.name);
	const { size, lines } = fitJob(readable(award.job));

	// AWARD_LEAD in two lines
	const lead = ['Most downloaded', 'Obsidian plugin for'];
	const top = lines.length === 1 ? 38 : 27;
	const words = lead.map((line, i) => text(LEFT, top + i * LEAD.line, line, { size: LEAD.size, fill: c.soft }));
	let y = top + LEAD.line + size * 1.02 + 2;
	for (const line of lines) {
		words.push(text(LEFT - 1, y, line, { size, weight: 'Bold', fill: c.ink, spacing: -size * 0.02 }));
		y += size * 1.06;
	}
	y += 25 - size * 1.06;
	// The winner's name is small, because the README around it has it as its title
	const holder = readable(award.places[0].name);
	const together = `${holder} · ${month}`;
	const nameSize = textWidth(holder, SIGNED, 'Bold') <= ROOM ? SIGNED : 13;
	const fits = textWidth(together, SIGNED, 'Bold') <= ROOM;
	const signature = (line: string, at: number, size = SIGNED) =>
		text(LEFT, at, line, { size, weight: 'Bold', fill: c.mark });
	if (fits) words.push(signature(together, y));
	else words.push(signature(shorten(holder, ROOM, nameSize, 'Bold'), y, nameSize), signature(month, y + 18));
	const drawn = award.downloads.length;
	const key =
		drawn < award.plugins
			? `Stars: top ${drawn} of ${award.plugins} plugins,`
			: `Each star: one of ${award.plugins} plugins,`;
	words.push(
		text(LEFT, 167, key, { size: 14, fill: c.faint }),
		text(LEFT, 183, 'sized by downloads', { size: 14, fill: c.faint }),
		`<g transform="translate(${LEFT - 1} 194.25) scale(0.75)" fill="none" stroke="${c.ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${MARK}</g>`,
		text(LEFT + 23, 208, 'Observatory', { size: 16, weight: 'Bold', fill: c.ink, spacing: -0.2 })
	);

	const lineY = top - 5.5;
	const [winner, ...others] = arrangeStars(
		`${month} ${name}`,
		award.downloads,
		{ ...PLATE, winner: { x: [0.355, 0.538], y: [0.49, 0.654] } },
		(x, y, winner) => fromPointer(x, y, winner, lineY)
	);
	const stars = others.map(({ x, y, radius, share }) => {
		// Too small to differ in size, so these differ in brightness
		const light = radius > PLATE.small ? 0.95 : 0.45 + 0.5 * Math.sqrt(share) * (PLATE.big / PLATE.small);
		const halo =
			radius > 1.6 ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius * 2.1)}" fill="url(#h)"/>` : '';
		return `${halo}<circle cx="${n(x)}" cy="${n(y)}" r="${radius.toFixed(2)}" fill="${c.star}" fill-opacity="${light.toFixed(1)}"/>`;
	});
	const [wx, wy] = [winner.x, winner.y];
	const [long, wide] = [PLATE.ring - 3, 2.4];
	const spikes = `M${n(wx - long)} ${n(wy)}L${n(wx)} ${n(wy - wide)}L${n(wx + long)} ${n(wy)}L${n(wx)} ${n(wy + wide)}zM${n(wx)} ${n(wy - long)}L${n(wx + wide)} ${n(wy)}L${n(wx)} ${n(wy + long)}L${n(wx - wide)} ${n(wy)}z`;
	const { from, bend } = pointer(winner, lineY);

	// Only the words are turned into shapes. The renderer would write each star at ten times its length.
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs>
<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.card[0]}"/><stop offset="1" stop-color="${c.card[1]}"/></linearGradient>
<radialGradient id="p" gradientUnits="userSpaceOnUse" cx="${n(wx)}" cy="${n(wy)}" r="150"><stop offset="0" stop-color="${c.plate[0]}"/><stop offset="1" stop-color="${c.plate[1]}"/></radialGradient>
<radialGradient id="g"><stop offset="0.2" stop-color="${c.glow}" stop-opacity="${c.glowing}"/><stop offset="0.5" stop-color="${c.glow}" stop-opacity="${c.glowing * 0.28}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="h"><stop offset="0.4" stop-color="${c.star}" stop-opacity="0.35"/><stop offset="1" stop-color="${c.star}" stop-opacity="0"/></radialGradient>
<clipPath id="k"><rect width="${WIDTH}" height="${HEIGHT}" rx="10"/></clipPath></defs>
<g clip-path="url(#k)"><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#c)"/><rect width="${PLATE.width}" height="${HEIGHT}" fill="url(#p)"/><path d="M${PLATE.width} 0V${HEIGHT}" stroke="${c.line}"/></g>
<rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="9.5" fill="none" stroke="${c.edge}"/>
${stars.join('')}
<circle cx="${n(wx)}" cy="${n(wy)}" r="${PLATE.ring - 1}" fill="url(#g)"/><circle cx="${n(wx)}" cy="${n(wy)}" r="${PLATE.big}" fill="${c.winner}"/><path d="${spikes}" fill="${c.winner}"/>
<g fill="none" stroke="${c.mark}" stroke-width="1.4"><circle cx="${n(wx)}" cy="${n(wy)}" r="${PLATE.ring}"/><path d="M${from.map(n).join(' ')}L${bend.map(n).join(' ')}H${LEFT - 6}"/></g>
${outlineWords(words.join(''))}</svg>`.replace(/\n/g, '');
}
