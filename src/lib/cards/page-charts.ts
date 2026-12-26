/**
 * Charts for embeds that stand as they do on our pages. Each one follows a component of the site,
 * named above it, so whoever changes one of them changes the other too (docs/sharing.md).
 * Sizes in `px` are the pixels of the page.
 */
import { dateTicks, formatCompact, formatCount, shortDate, valueTicks } from '$lib/downloads/axis';
import { CHANGE_STEPS } from '$lib/downloads/change';
import { placeNames } from '$lib/downloads/place-names';
import { toDate, toDay } from '$lib/downloads/series';
import type { LeaderPlaces, TilePlace } from '$lib/page-data';
import { SHIFTS, climberOf, downloadsText, placesByUse, shareText, shiftOf, type InUse, type Shift, type UseRange } from '$lib/in-use';
import { ordinal } from '$lib/plugin-opening';
import type { NamedPlugin, TwoByTwoChart } from '$lib/two-by-two';
import type { Stretch } from '$lib/version-line';
import {
	DATES,
	GRAY,
	OTHERS,
	baseline,
	fade,
	focused,
	frameOf,
	grid,
	inset,
	join,
	keyHeight,
	placeKey,
	px,
	scaleLines,
	stretches,
	stroke,
	track,
	type,
	wordsBelow,
	type DateSpan,
	type KeyItem,
	type Values
} from './charts';
import {
	COLORS,
	FAINT,
	GREEN,
	INK,
	MARGIN,
	NIGHT,
	ORANGE,
	SOFT,
	colorOf,
	readable,
	shorten,
	text,
	textWidth,
	type Box
} from './draw';
import { drawing, fading, isChosen, tint } from './drawing';

type Draw = (box: Box) => string;
type Spot = [x: number, y: number, width: number, height: number, name: string, says: string];

const n = (value: number) => +value.toFixed(1);
/** The two sizes of type in our charts: beside a scale, and for names */
const small = () => type(22);
const usual = () => type(26);
const below = (box: Box, height: number): Box => ({ ...box, y: box.y + height, height: box.height - height });
const spots = (all: Spot[]) =>
	drawing.marks.push({
		kind: 'spots',
		spots: all.map(([x, y, width, height, ...words]) => [n(x), n(y), n(width), n(height), ...words])
	});
const rect = (x: number, y: number, width: number, height: number, fill: string, more = '') =>
	`<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, width))}" height="${n(Math.max(0, height))}" fill="${fill}"${more}/>`;
const line = (d: string, opacity: number, width = 1.4) =>
	`<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width="${width}"/>`;

/** The gray of the line for an earlier period */
const BEFORE = '#71717c';
/** The gray of everything together */
export const TOGETHER = '#71717b';

/** Above the chart, unless there is only one color to explain */
function keyed(items: KeyItem[], box: Box, question = ''): [drawn: string, rest: Box] {
	if (!items.length) return ['', box];
	return [placeKey(items, box, question), below(box, keyHeight(items, question) + 4)];
}

/** DownloadsChart.svelte, and the weeks on /new */
export function pageBars(
	values: Values,
	dates: DateSpan,
	{
		color: own = GREEN,
		before = [] as Values,
		beforeName = '',
		pale = [] as number[],
		cut = [] as number[],
		marked = [] as number[],
		lit = undefined as number | undefined,
		key = [] as KeyItem[]
	} = {}
): Draw {
	return (box) => {
		const [drawnKey, rest] = keyed(key, box);
		const color = tint(0, own);
		const highest = Math.max(
			1,
			...values.map((value, i) => (cut.includes(i) ? 0 : (value ?? 0))),
			...before.map((value) => value ?? 0)
		);
		const max = highest * (cut.length ? 1.15 : 1.05);
		const plot = { ...inset(rest, valueTicks(max).map(formatCompact)), y: rest.y, height: rest.height - DATES };
		const { middle, under, over } = frameOf(plot, values.length, dates);
		const slot = plot.width / values.length;
		const tall = (value: number) => (Math.min(max, value) / max) * plot.height;
		track(
			middle,
			dates,
			[
				{ name: '', color, values, format: formatCount },
				...(before.length ? [{ name: beforeName, color: BEFORE, values: before, format: formatCount }] : [])
			],
			(value) => value / max
		);
		const bars = values
			.map((value, i) =>
				value
					? rect(
							plot.x + (i + 0.1) * slot,
							plot.y + plot.height - tall(value),
							slot * 0.8,
							tall(value),
							lit !== undefined && i !== lit ? OTHERS : color,
							pale.includes(i) || cut.includes(i) ? ' fill-opacity="0.4"' : ''
						)
					: ''
			)
			.join('');
		const earlier = stretches(before, middle, max)
			.map((points) => {
				const d = `M${join(points)}`;
				return `<path d="${d}" fill="none" stroke="${NIGHT}" stroke-opacity="0.7" stroke-width="${n(px(4))}" stroke-linejoin="round" stroke-linecap="round"/>${stroke(d, BEFORE, px(1.75))}`;
			})
			.join('');
		const ticks = marked
			.map((i) =>
				rect(plot.x + (i + 0.5) * slot - px(1.5), plot.y + plot.height + 3, px(3), px(7), ORANGE, ` rx="${px(1.5)}"`)
			)
			.join('');
		return `${drawnKey}${under}${grid(max, plot, formatCompact)}${bars}${earlier}${over}${ticks}`;
	};
}

/**
 * VersionChart.svelte: the total, in the color of the version that was the newest. `whole` is cut from
 * the whole line, because a version keeps its color in every period. `from` and `to` are days of it.
 */
export function pageVersions(
	whole: Stretch[],
	totals: Values,
	start: string,
	end: string,
	{
		from: first = 0,
		to: last = totals.length - 1,
		/** Days on which the total was put right, which would press the rest flat */
		jumps = [] as number[],
		says = ''
	} = {}
): Draw {
	return (box) => {
		const newest = totals.length - 1;
		const all = whole.map((part, i) => ({ ...part, i }));
		const parts = all.filter(({ from, to }) => (to > first || to === newest) && from < last + Number(last === newest));
		const nameOf = ({ versions, latest, name }: Stretch) => (versions.length > 1 ? name : latest);
		const colorIn = (at: number) => (!drawing.focus ? colorOf(parts[at].i) : at === parts.length - 1 ? GREEN : GRAY);
		const key: KeyItem[] = parts.map((part, i) => ({
			id: part.name,
			name: nameOf(part),
			color: colorIn(i),
			shape: 'dot'
		}));
		// Many versions would leave no room for the chart, and the large ones are named below it
		const [drawnKey, rest] = !drawing.focus && keyHeight(key) <= box.height * 0.2 ? keyed(key, box) : ['', box];
		const highest = totals
			.slice(first, last + 1)
			.map((value, i) => (jumps.some((day) => first + i >= day && first + i < day + 7) ? 0 : (value ?? 0)));
		const max = Math.max(1, ...highest) * 1.08;
		const strip = px(20);
		const plot = { ...inset(rest, valueTicks(max).map(formatCompact)), y: rest.y, height: rest.height - DATES - strip };
		const days = Math.max(1, last - first);
		const dateOf = (day: number) => toDate(toDay(start) + day);
		const dates = { from: dateOf(first), to: last === newest ? end : dateOf(last) };
		const { middle, under } = frameOf(plot, last - first + 1, dates);
		const x = (day: number) => n(middle.x + ((day - first) / days) * middle.width);
		const y = (value: number) => n(plot.y + plot.height * (1 - Math.min(1, value / max)));
		const floor = n(plot.y + plot.height);
		const step = Math.max(1, Math.floor(days / 400));
		const faded = fading(key);

		const picked = Array.from({ length: Math.ceil((days + 1) / step) }, (_, i) => Math.min(last, first + i * step));
		const partOn = (day: number) =>
			Math.max(
				0,
				parts.findLastIndex(({ from }) => from <= day)
			);
		drawing.marks.push({
			kind: 'track',
			x: n(middle.x),
			y: n(plot.y),
			width: n(middle.width),
			height: n(plot.height),
			heads: picked.map((day) => shortDate(dateOf(day))),
			lines: [
				{
					name: '',
					color: colorIn(partOn(last)),
					at: picked.map((day) => (totals[day] === null ? null : y(totals[day]!))),
					says: picked.map((day) =>
						totals[day] === null
							? null
							: `${formatCount(Math.round(totals[day]!))}${says && ` ${says}`} with version ${nameOf(parts[partOn(day)])}`
					)
				}
			]
		});
		const shapes = parts
			.map((part, i) => {
				const [from, to] = [Math.max(first, part.from), Math.min(last, part.to)];
				// Broken where nothing is known
				const runs: number[][] = [[]];
				const add = (day: number) => {
					if (totals[day] !== null) runs[runs.length - 1].push(day);
					else if (runs[runs.length - 1].length) runs.push([]);
				};
				for (let day = from; day < to; day += step) add(day);
				add(to);
				const color = colorIn(i);
				const wide = x(to) - x(from);
				const words = nameOf(part);
				return fade(
					runs
						.filter((run) => run.length)
						.map((run) => {
							const path = run.map((day) => `${x(day)} ${y(totals[day]!)}`).join('L');
							return (
								`<path d="M${path}L${x(run[run.length - 1])} ${floor}L${x(run[0])} ${floor}Z" fill="${color}" fill-opacity="0.2"/>` +
								`<path d="M${path}" fill="none" stroke="${color}" stroke-width="${n(px(3))}" stroke-linejoin="round"/>`
							);
						})
						.join('') +
						rect(x(from), floor, wide, px(4), color) +
						(wide >= 0.07 * plot.width && textWidth(words, small()) < wide - 4
							? text((x(from) + x(to)) / 2, floor + px(4) + small() * 1.1, words, {
									size: small(),
									fill: FAINT,
									anchor: 'middle'
								})
							: ''),
					faded(key[i])
				);
			})
			.join('');
		const labels = dateTicks(dates.from, dates.to).map(({ date, label }): [number, string] => [
			x(toDay(date) - toDay(start)),
			label
		]);
		return `${drawnKey}${under}${grid(max, plot, formatCompact)}${shapes}${wordsBelow(labels, { ...plot, height: plot.height + strip })}`;
	};
}

/** FoundTogether.svelte: from the share of all vaults to the share of the vaults with this plugin */
export function pageTogether(
	name: string,
	all: Array<{ id: string; name: string; share: number; usual: number; both: number }>,
	hide = new Set<string>()
): Draw {
	return (box) => {
		const percent = (share: number) => `${Math.round(share * 100)}%`;
		const own = tint(0, GREEN);
		const [drawnKey, rest] = keyed(
			[
				{ id: 'share', name: `Vaults with ${name}`, color: own, shape: 'dot' as const },
				{ id: 'usual', name: 'All public vaults', color: INK, shape: 'ring' as const }
			].filter(({ id }) => !hide.has(id)),
			box
		);
		const end = Math.min(
			1,
			Math.ceil(Math.max(...all.map(({ share, usual }) => (hide.has('share') ? usual : share))) * 10 + 0.4) / 10
		);
		const ticks = Array.from({ length: Math.floor(end * 5 + 0.001) + 1 }, (_, i) => i / 5);
		const start = drawing.edge + Math.min(px(220), drawing.width * 0.34);
		const width = drawing.width - drawing.edge - px(42) - start;
		const x = (share: number) => n(start + (share / end) * width);
		const height = (rest.height - px(20)) / all.length;
		const faded = fading(all);
		spots(
			all.map(({ name: other, share, usual, both }, i) => [
				drawing.edge,
				rest.y + i * height,
				drawing.width - 2 * drawing.edge,
				height,
				other,
				`${formatCount(both)} vaults have both, which is ${percent(share)} of those with ${name} and compares with ${percent(usual)} of all`
			])
		);
		const foot = rest.y + all.length * height;
		return (
			drawnKey +
			ticks.map((tick) => line(`M${x(tick)} ${n(rest.y)}V${n(foot)}`, 0.1)).join('') +
			all
				.map((other, i) => {
					const y = n(rest.y + (i + 0.5) * height);
					const [from, to] = [x(other.usual), x(other.share)];
					return fade(
						text(drawing.edge, y + usual() * 0.35, shorten(other.name, start - drawing.edge - 24, usual()), {
							size: usual()
						}) +
							(hide.size
								? ''
								: rect(Math.min(from, to), y - px(2), Math.abs(to - from), px(4), own, ' fill-opacity="0.45"')) +
							(hide.has('usual')
								? ''
								: `<circle cx="${from}" cy="${y}" r="${n(px(5))}" fill="${NIGHT}" stroke="${INK}" stroke-opacity="0.5" stroke-width="${n(px(2))}"/>`) +
							(hide.has('share')
								? ''
								: `<circle cx="${to}" cy="${y}" r="${n(px(8))}" fill="${own}"/>` +
									text(to + px(14), y + small() * 0.35, percent(other.share), { size: small() })),
						faded(other),
						0.3
					);
				})
				.join('') +
			ticks
				.map((tick) =>
					text(x(tick), foot + small() * 1.3, percent(tick), { size: small(), fill: FAINT, anchor: 'middle' })
				)
				.join('')
		);
	};
}

export interface ScatterDot {
	id: string;
	name: string;
	downloads: number;
	/** From 0 to 100 */
	x: number;
	says: string;
	kind: 'self' | 'orange' | 'blue';
}
const BLUE_DOT = '#2563ec';
const SCATTER_LINES = [1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000];

/** PluginScatter.svelte. The most downloaded come first. */
export function pageScatter(
	dots: ScatterDot[],
	colors: Partial<Record<ScatterDot['kind'], string>>,
	axis: Array<[x: number, label: string]>,
	question = ''
): Draw {
	return (box) => {
		const own = dots.find(({ kind }) => kind === 'self');
		const [self, orange, blue] = ['#059668', ORANGE, BLUE_DOT].map((color, i) => tint(i, color));
		const gray = drawing.focus && !!own;
		const paint = {
			self: `fill="${self}"`,
			orange: `fill="${gray ? GRAY : orange}" fill-opacity="${gray ? 0.6 : 0.85}"`,
			blue: `fill="${gray ? GRAY : blue}" fill-opacity="0.6"`
		};
		const key = (['self', 'orange', 'blue'] as const).flatMap((kind): KeyItem[] =>
			colors[kind]
				? [
						{
							name: colors[kind]!,
							color: { self, orange, blue }[kind],
							shape: 'dot',
							...(kind === 'self' ? { id: own?.id } : { faint: kind === 'orange' ? 0.85 : 0.6 })
						}
					]
				: []
		);
		const [drawnKey, rest] = gray ? ['', box] : keyed(key, box);
		const low = Math.log10(Math.max(1, dots[dots.length - 1].downloads * 0.85));
		const high = Math.log10(dots[0].downloads * 1.25);
		const height = (downloads: number) => (Math.log10(Math.max(1, downloads)) - low) / Math.max(0.1, high - low);
		const lines = SCATTER_LINES.filter((line) => height(line) > 0 && height(line) < 1);
		const plot = {
			...inset(rest, lines.map(formatCompact)),
			y: rest.y,
			height: rest.height - DATES - (question ? small() * 1.5 : 0)
		};
		const placed = dots.map((dot) => ({
			...dot,
			cx: plot.x + (dot.x / 100) * plot.width,
			cy: plot.y + (1 - Math.max(0, height(dot.downloads))) * plot.height,
			r: px(dot.kind === 'self' ? 10 : 6)
		}));
		const faded = fading(placed);
		spots(placed.map(({ cx, cy, r, name, says }) => [cx - r, cy - r, 2 * r, 2 * r, name, says]));

		// Both colors get names, taking turns from the most downloaded
		const [first, second] = [
			placed.filter(({ kind }) => kind === 'blue'),
			placed.filter(({ kind }) => kind === 'orange')
		];
		const turns = Array.from({ length: Math.max(first.length, second.length) }, (_, i) => [
			...first.slice(i, i + 1),
			...second.slice(i, i + 1)
		]).flat();
		const chosen = placed.filter(({ id, name }) => isChosen(name, id));
		const taken: Array<{ left: number; right: number; y: number }> = [];
		const named = new Map<string, string>();
		const most = drawing.width < 800 ? 7 : own ? 22 : 14;
		for (const { id, name, cx, cy, r, x } of [...chosen, ...placed.filter(({ kind }) => kind === 'self'), ...turns]) {
			if (named.size >= most) break;
			if (named.has(id)) continue;
			const words = shorten(name, px(150), small());
			const long = textWidth(words, small());
			const reach = r + px(4);
			const left = x > 60 ? cx - reach - long : cx + reach;
			const right = left + long;
			const must = id === own?.id || isChosen(name, id);
			if (left < 4 || right > drawing.width - 4) continue;
			if (!must && chosen.length) continue;
			if (taken.some((other) => Math.abs(other.y - cy) < px(17) && other.left < right + 6 && other.right > left - 6))
				continue;
			const covers = placed.some(
				(dot) => dot.id !== id && Math.abs(dot.cy - cy) < px(11) && dot.cx > left - px(4) && dot.cx < right + px(4)
			);
			if (own && !must && covers) continue;
			taken.push({ left: Math.min(left, cx), right: Math.max(right, cx), y: cy });
			named.set(id, text(left, cy + small() * 0.35, words, { size: small(), halo: true }));
		}
		const circles = [...placed]
			.sort((a, b) => Number(a.kind === 'self') - Number(b.kind === 'self'))
			.map((dot) =>
				fade(
					`<circle cx="${n(dot.cx)}" cy="${n(dot.cy)}" r="${n(dot.r)}" ${paint[dot.kind]} stroke="${NIGHT}" stroke-width="1.4"/>`,
					faded(dot),
					0.3
				)
			)
			.join('');
		const labels = axis.map(([at, label]): [number, string] => [plot.x + (at / 100) * plot.width, label]);
		return (
			drawnKey +
			scaleLines(
				lines.map((value) => [height(value), formatCompact(value)]),
				1,
				plot
			) +
			circles +
			[...named.values()].join('') +
			baseline(plot) +
			wordsBelow(labels, plot) +
			(question
				? text(plot.x + plot.width / 2, plot.y + plot.height + DATES + small() * 0.9, question, {
						size: small(),
						fill: FAINT,
						anchor: 'middle'
					})
				: '')
		);
	};
}

/** The colors of change.ts, from the smallest change to the largest: a tile and the words on it */
const TILE_UP = [
	['#022c22', '#d1fae5'],
	['#064e3b', '#ecfdf5'],
	['#065f46', '#fffffd'],
	['#047857', '#fffffe']
];
const TILE_DOWN = [
	['#431407', '#ffedd5'],
	['#7c2d12', '#fff7ed'],
	['#9a3412', '#fffffc'],
	['#c2410c', '#fffffe']
];
const TILE_SAME = ['#3f3f46', '#f4f4f5'];
function toneOf(change: number | null, reach: number) {
	if (change === null || Math.round(change * 100) === 0) return TILE_SAME;
	const size = Math.abs(Math.round(change * 100)) / 100 / reach;
	return (change > 0 ? TILE_UP : TILE_DOWN)[CHANGE_STEPS.findLastIndex(({ from }) => size >= from)];
}

export interface PageTile {
	id: string;
	name: string;
	note: string;
	change: number | null;
	wide: TilePlace;
	/** null when a phone has no room for it */
	narrow: TilePlace | null;
}
/** Heights of Treemap.svelte in hundredths of its width */
const TILE_SHAPES = { tall: [68, 120], flat: [26, 95], full: [40, 140] };

/** Treemap.svelte, with every tile in its place on the page */
export function pageTiles(
	tiles: PageTile[],
	shape: keyof typeof TILE_SHAPES,
	{ reach = 1, tones }: { reach?: number; tones?: string[] } = {}
): Draw {
	return (box) => {
		const [left, width] = [drawing.edge, drawing.width - 2 * drawing.edge];
		let [scale, rest] = ['', { ...box, height: box.height - 6 }];
		if (!tones) {
			// ChangeScale.svelte
			const most = Math.round(CHANGE_STEPS[CHANGE_STEPS.length - 1].from * reach * 100);
			const swatches = [...TILE_DOWN].reverse().concat([TILE_SAME], TILE_UP);
			const [size, wide] = [small(), px(16)];
			const words = [`−${most}% or more`, `+${most}% or more`];
			let x = left + width - textWidth(words[1], size) - 12 - swatches.length * wide - 12 - textWidth(words[0], size);
			scale = text(x, box.y + size * 0.9, words[0], { size, fill: FAINT });
			x += textWidth(words[0], size) + 12;
			scale += swatches.map(([fill], i) => rect(x + i * wide, box.y, wide + 0.5, px(12), fill)).join('');
			scale += text(x + swatches.length * wide + 12, box.y + size * 0.9, words[1], { size, fill: FAINT });
			rest = below(rest, size + 14);
		}
		const [wideHeight, narrowHeight] = TILE_SHAPES[shape];
		const goal = (100 * rest.height) / width;
		const isWide = Math.abs(Math.log(goal / wideHeight)) <= Math.abs(Math.log(goal / narrowHeight));
		const unit = width / 100;
		const stretch = goal / (isWide ? wideHeight : narrowHeight);
		const shown = tiles.flatMap((tile, i) => {
			const place = isWide ? tile.wide : tile.narrow;
			return place ? [{ ...tile, i, place }] : [];
		});
		const faded = fading(shown);
		// In one color, only the highlighted tile or the first one has it
		const main = shown.find(({ id, name }) => isChosen(name, id)) ?? shown[0];
		spots(
			shown.map(({ name, note, place: [x, y, w, h] }) => [
				left + x * unit,
				rest.y + y * unit * stretch,
				w * unit,
				h * unit * stretch,
				name,
				note
			])
		);
		return (
			scale +
			shown
				.map((tile) => {
					const [x, y, w, h] = tile.place.map((value) => value * unit);
					const box = { x: left + x + 1.4, y: rest.y + y * stretch + 1.4, width: w - 2.8, height: h * stretch - 2.8 };
					const [fill, ink] = !tones
						? toneOf(tile.change, reach)
						: drawing.focus
							? [tile === main ? tint(0, GREEN) : GRAY, INK]
							: [tones[tile.i % tones.length], '#fffffe'];
					return fade(
						rect(box.x, box.y, box.width, box.height, fill, ' rx="4"') +
							tileWords(tile.name, tile.note, box, Math.abs(tile.place[4]) * unit * Math.min(1, stretch), ink),
						faded(tile),
						0.28
					);
				})
				.join('')
		);
	};
}

/** The name and the number on a tile, as large as on the page or a little smaller where that has no room */
function tileWords(name: string, note: string, box: Box, wanted: number, fill: string): string {
	const pad = Math.min(box.width * 0.08, px(8));
	const room = box.width - 2 * pad;
	const least = drawing.width < 800 ? 13 : 11;
	const write = (lines: string[], size: number) =>
		lines
			.map((words, i) =>
				text(box.x + pad, box.y + pad * 0.7 + size * (0.95 + i * 1.2), words, {
					size: n(size),
					fill,
					...(i && i === lines.length - 1 ? { opacity: 0.9 } : {})
				})
			)
			.join('');
	const fits = (lines: string[], size: number) =>
		lines.length * size * 1.2 + pad * 1.2 <= box.height && lines.every((words) => textWidth(words, size) <= room);
	for (let size = Math.max(least, wanted); size >= least; size *= 0.92) {
		const lines: string[] = [];
		for (const word of name.split(' ')) {
			const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
			if (lines.length && textWidth(longer, size) <= room) lines[lines.length - 1] = longer;
			else lines.push(word);
		}
		if (fits([...lines, note], size)) return write([...lines, note], size);
	}
	const cut = shorten(name, room, least);
	const both = cut === name || cut.length > 5 ? [cut, note] : [note];
	for (const lines of [both, both.slice(0, 1)]) if (fits(lines, least)) return write(lines, least);
	const middle = { size: least, fill, anchor: 'middle' as const };
	if (textWidth(note, least) > box.width - 4 || box.height < least * 1.1) return '';
	return text(box.x + box.width / 2, box.y + box.height / 2 + least * 0.35, note, middle);
}

/** LeadersReplay.svelte, as it opens: each name above its bar */
export function pageReplay(bars: Array<{ id: string; name: string; value: number; color: number }>): Draw {
	return (box) => {
		const all = focused(bars.map((bar) => ({ ...bar, color: colorOf(bar.color) }))).map((bar, i) => ({
			...bar,
			color: tint(i, bar.color, bar.name)
		}));
		const [left, width] = [drawing.edge, drawing.width - 2 * drawing.edge];
		const height = Math.min(px(52), box.height / all.length);
		const longest = Math.max(1, ...all.map(({ value }) => value));
		const size = Math.min(usual(), height * 0.44);
		const thick = Math.min(px(14), height * 0.36);
		const faded = fading(all);
		spots(
			all.map(({ name, value }, i) => [
				left,
				box.y + i * height,
				width,
				height,
				name,
				`${formatCount(Math.round(value))} downloads`
			])
		);
		return all
			.map((bar, i) => {
				const y = box.y + i * height;
				const number = formatCount(Math.round(bar.value));
				return fade(
					text(left, y + size, shorten(bar.name, width - textWidth(number, size) - 20, size), { size }) +
						text(left + width, y + size, number, { size, fill: FAINT, anchor: 'end' }) +
						rect(left, y + size * 1.32, Math.max(4, (bar.value / longest) * width), thick, bar.color, ' rx="2.5"'),
					faded(bar),
					0.3
				);
			})
			.join('');
	};
}

export interface TimelineRow {
	id: string;
	name: string;
	/** Downloads a week, newest last */
	weekly: Values;
	/** Positions in `weekly` that don't set the scale */
	jumps: number[];
	releases: Array<[weeksAgo: number, versions: string[]]>;
	week: number | null;
	note: string;
}
/** MakerTimeline.svelte: a row for each plugin, all on one time axis, each on its own scale */
export function pageTimeline(rows: TimelineRow[], count: number, end: string): Draw {
	return (box) => {
		const narrow = drawing.width < 800;
		const all = fitting(rows, (box.height - 2 * DATES) / px(narrow ? 78 : 56));
		const color = tint(0, COLORS[0]);
		const some = all.some(({ releases }) => releases.some(([ago]) => ago < count));
		const [drawnKey, rest] = keyed(
			[
				{ name: 'Weekly downloads', color, shape: 'bar' },
				...(some ? [{ name: 'New version', color: ORANGE, shape: 'tick' as const }] : [])
			],
			box
		);
		const height = Math.min(px(120), (rest.height - DATES * 0.8) / all.length);
		const numbers = Math.max(
			...all.map(({ week, note }) =>
				Math.max(textWidth(week === null ? 'No count' : formatCount(week), usual(), 'Bold'), textWidth(note, small()))
			)
		);
		const start = drawing.edge + (narrow ? 0 : Math.min(px(230), drawing.width * 0.24));
		const plotWidth = drawing.width - drawing.edge - numbers - px(20) - start;
		const from = toDate(toDay(end) - 7 * count + 1);
		const faded = fading(all);
		const drawnRows = all
			.map((row, i) => {
				const y = rest.y + i * height;
				const weekly = row.weekly.slice(-count);
				const offset = count - weekly.length;
				const hidden = row.weekly.length - weekly.length;
				const jumps = new Set(row.jumps.map((week) => week - hidden));
				const max = Math.max(1, ...weekly.map((value, week) => (jumps.has(week) ? 0 : (value ?? 0))));
				const x = (week: number) => n(start + ((offset + week) / count) * plotWidth);
				const head = narrow ? usual() * 1.35 : 0;
				const plot = { x: start, y: y + px(8) + head, width: plotWidth, height: height - px(26) - head };
				const floor = plot.y + plot.height;
				let area = '';
				let ground = '';
				let open = false;
				weekly.forEach((value, week) => {
					if (value === null) {
						if (open) area += `V${n(floor)}Z`;
						open = false;
						return;
					}
					const top = n(floor - (Math.min(value, max) / max) * plot.height);
					area += `${open ? '' : `M${x(week)} ${n(floor)}`}V${top}H${x(week + 1)}`;
					ground += `M${x(week)} ${n(floor)}H${x(week + 1)}`;
					open = true;
				});
				if (open) area += `V${n(floor)}Z`;
				drawing.marks.push({
					kind: 'track',
					x: n(start + plotWidth / count / 2),
					y: n(plot.y),
					width: n(plotWidth * (1 - 1 / count)),
					height: n(plot.height),
					heads: Array.from(
						{ length: count },
						(_, week) => `Week to ${shortDate(toDate(toDay(end) - 7 * (count - 1 - week)))}`
					),
					lines: [
						{
							name: row.name,
							color,
							at: Array.from({ length: count }, (_, week) => {
								const value = weekly[week - offset] ?? null;
								return week < offset || value === null ? null : n(floor - (Math.min(value, max) / max) * plot.height);
							}),
							says: Array.from({ length: count }, (_, week) => {
								const value = weekly[week - offset] ?? null;
								return week < offset || value === null ? null : formatCount(value);
							})
						}
					]
				});
				const marks = row.releases
					.filter(([ago]) => ago < count)
					.map(([ago]) =>
						rect(
							start + ((count - ago - 0.5) / count) * plotWidth - px(1),
							floor + px(3),
							px(2),
							px(8),
							ORANGE,
							' rx="1.4"'
						)
					)
					.join('');
				const middle = narrow ? y + px(8) + usual() * 0.8 : plot.y + plot.height * 0.45;
				const right = drawing.width - drawing.edge;
				return fade(
					line(`M${drawing.edge} ${n(y)}H${n(right)}`, 0.12) +
						`<path d="${area}" fill="${color}"/>` +
						line(ground, 0.5, 2) +
						marks +
						text(
							drawing.edge,
							middle,
							shorten(row.name, narrow ? plotWidth : start - drawing.edge - 24, usual(), 'Bold'),
							{ size: usual(), weight: 'Bold' }
						) +
						text(right, plot.y + plot.height * 0.45, row.week === null ? 'No count' : formatCount(row.week), {
							size: usual(),
							weight: 'Bold',
							anchor: 'end'
						}) +
						text(right, plot.y + plot.height * 0.45 + small() * 1.3, row.note, {
							size: small(),
							fill: FAINT,
							anchor: 'end'
						}),
					faded(row),
					0.3
				);
			})
			.join('');
		const axis = { x: start, y: rest.y, width: plotWidth, height: all.length * height };
		const labels = dateTicks(from, end).map(({ date, label }): [number, string] => [
			start + ((toDay(date) - toDay(from)) / (7 * count)) * plotWidth,
			label
		]);
		return `${drawnKey}${drawnRows}${wordsBelow(labels, axis, 18)}`;
	};
}

/** Columns with their number above them: DownloadHistogram.svelte, and the months on /departed */
export function pageColumns(
	values: number[],
	{
		color,
		lit,
		names,
		labels,
		reach = 0.88
	}: {
		color: string;
		/** The columns in the strong color, where the others are pale */
		lit?: { at: number; pale: string };
		names: string[];
		labels: Array<[index: number, label: string]>;
		/** Height of the highest one */
		reach?: number;
	}
): Draw {
	return (box) => {
		const strong = tint(0, drawing.focus ? GREEN : color);
		const plot = { x: drawing.edge, y: box.y, width: drawing.width - 2 * drawing.edge, height: box.height - DATES };
		const slot = plot.width / values.length;
		const gap = Math.min(px(4), slot * 0.2);
		const most = Math.max(1, ...values);
		const room = Math.min(reach, 1 - (small() * 1.5) / plot.height);
		spots(values.map((value, i) => [plot.x + i * slot, plot.y, slot, plot.height, names[i], formatCount(value)]));
		const widest = Math.max(...values.map((value) => textWidth(formatCount(value), small())));
		return (
			values
				.map((value, i) => {
					const height = (value / most) * room * plot.height;
					const top = plot.y + plot.height - height;
					const pale = lit && i !== lit.at;
					return (
						rect(
							plot.x + i * slot + gap / 2,
							top,
							slot - gap,
							height,
							pale ? (drawing.focus ? GRAY : lit.pale) : strong
						) +
						(widest < slot + 6
							? text(plot.x + (i + 0.5) * slot, top - small() * 0.4, formatCount(value), {
									size: small(),
									fill: FAINT,
									anchor: 'middle'
								})
							: '')
					);
				})
				.join('') +
			baseline(plot) +
			wordsBelow(
				labels.map(([i, label]) => [plot.x + (i + 0.5) * slot, label]),
				plot
			)
		);
	};
}

/** Bars of two parts: the weeks of the guide about falling downloads */
export function pageStacks(
	parts: Array<{ name: string; color: string; values: number[] }>,
	dates: DateSpan,
	labels: Array<[number, string]>
): Draw {
	return (box) => {
		const all = parts.map((part, i) => ({ ...part, color: tint(i, part.color, part.name) }));
		const [drawnKey, rest] = keyed(
			all.map(({ name, color }) => ({ name, color, shape: 'bar' })),
			box
		);
		const count = parts[0].values.length;
		const sums = Array.from({ length: count }, (_, i) => all.reduce((sum, { values }) => sum + values[i], 0));
		const max = Math.max(...sums) * 1.05;
		const plot = { ...inset(rest, valueTicks(max).map(formatCompact)), y: rest.y, height: rest.height - DATES };
		const { middle, under, over } = frameOf(plot, count, dates, { labels });
		const slot = plot.width / count;
		const faded = fading(all);
		track(
			middle,
			dates,
			all.map(({ name, color, values }) => ({ name, color, values, format: formatCompact })),
			(value) => value / max
		);
		const base = new Array(count).fill(0);
		const bars = all
			.map((part) =>
				fade(
					part.values
						.map((value, i) => {
							base[i] += value;
							return rect(
								plot.x + (i + 0.1) * slot,
								plot.y + plot.height * (1 - base[i] / max),
								slot * 0.8,
								(value / max) * plot.height,
								part.color
							);
						})
						.join(''),
					faded(part)
				)
			)
			.join('');
		return `${drawnKey}${under}${grid(max, plot, formatCompact)}${bars}${over}`;
	};
}

/** As many as there is room for, the highlighted ones among them */
function fitting<T extends { id: string; name: string }>(all: T[], room: number): T[] {
	const count = Math.max(1, Math.floor(room));
	const chosen = all.filter(({ id, name }) => isChosen(name, id)).slice(0, count);
	const others = all.filter((one) => !chosen.includes(one)).slice(0, count - chosen.length);
	return all.filter((one) => chosen.includes(one) || others.includes(one));
}

/** ReleaseBars.svelte in the grid on /updates */
export function pageWaves(
	all: Array<{ id: string; name: string; version: string; line: string; daily: Values; releases: number[] }>,
	end: string
): Draw {
	return (box) => {
		const [day, version] = [tint(0, BLUE_DOT), tint(1, ORANGE)];
		const [drawnKey, rest] = keyed(
			[
				{ name: 'Daily downloads', color: day, shape: 'bar' },
				{ name: 'New version', color: version, shape: 'bar' }
			],
			box
		);
		const columns = drawing.width < 800 ? 1 : drawing.width < 1100 ? 2 : 3;
		const shown = fitting(all, columns * Math.min(columns === 1 ? 3 : 2, Math.floor(rest.height / px(100))));
		const rows = Math.ceil(shown.length / columns);
		const gap = px(36);
		const width = (drawing.width - 2 * drawing.edge - (columns - 1) * gap) / columns;
		const height = rest.height / rows;
		const short = (date: string) => shortDate(date).replace(/, \d+$/, '');
		const faded = fading(shown);
		return (
			drawnKey +
			shown
				.map((one, i) => {
					const [x, y] = [drawing.edge + (i % columns) * (width + gap), rest.y + Math.floor(i / columns) * height + 4];
					const lines = [usual() * 1.0, usual() * 1.0 + small() * 1.45];
					const plot = { x, y: y + lines[1] + px(10), width, height: height - lines[1] - px(10) - small() * 2.3 };
					const slot = width / one.daily.length;
					const max = Math.max(1, ...one.daily.map((value) => value ?? 0));
					spots(
						one.daily.map((value, at) => [
							x + at * slot,
							plot.y,
							slot,
							plot.height,
							`${one.name}, ${shortDate(toDate(toDay(end) - one.daily.length + 1 + at))}`,
							value === null
								? 'No count'
								: `${formatCount(value)} downloads${one.releases.includes(at) ? ', a new version appeared' : ''}`
						])
					);
					const size = shorten(one.version, px(90), small());
					return fade(
						text(x, y + lines[0], shorten(one.name, width - textWidth(size, small()) - 16, usual(), 'Bold'), {
							size: usual(),
							weight: 'Bold'
						}) +
							text(x + width, y + lines[0], size, { size: small(), fill: SOFT, anchor: 'end' }) +
							text(x, y + lines[1], shorten(one.line, width, small()), { size: small(), fill: FAINT }) +
							one.daily
								.map((value, at) => {
									if (!value) return '';
									const tall = (value / max) * plot.height;
									const lit = one.releases.includes(at);
									return rect(
										x + (at + 0.12) * slot,
										plot.y + plot.height - tall,
										slot * 0.76,
										tall,
										lit ? version : day,
										lit ? '' : ' fill-opacity="0.55"'
									);
								})
								.join('') +
							baseline(plot) +
							text(x, plot.y + plot.height + small() * 1.3, short(toDate(toDay(end) - one.daily.length + 1)), {
								size: small(),
								fill: FAINT
							}) +
							text(x + width, plot.y + plot.height + small() * 1.3, short(end), {
								size: small(),
								fill: FAINT,
								anchor: 'end'
							}),
						faded(one),
						0.3
					);
				})
				.join('')
		);
	};
}

/** LeadersChart.svelte: places from week to week, with bends between them */
export function pagePlaces(plugins: LeaderPlaces['plugins'], end: string, hide = new Set<string>()): Draw {
	const LAST = 11;
	return (box) => {
		const all = focused(
			plugins
				.map(({ name, ...plugin }, i) => ({ ...plugin, name: readable(name), color: colorOf(i), place: i + 1 }))
				.filter(({ id }) => !hide.has(id))
		).map((plugin, i) => ({
			...plugin,
			color: tint(i, plugin.color, plugin.name)
		}));
		const weeks = plugins[0].ranks.length;
		const numbers = textWidth('11+', small()) + px(10);
		const names = Math.min(px(190), drawing.width * 0.3);
		const plot = {
			x: drawing.edge + numbers,
			y: box.y,
			width: drawing.width - 2 * drawing.edge - numbers - names,
			height: box.height - 8
		};
		const row = plot.height / LAST;
		const x = (week: number) => n(plot.x + (week / Math.max(1, weeks - 1)) * plot.width);
		const y = (rank: number) => n(plot.y + (Math.min(rank, LAST) - 0.5) * row);
		const faded = fading(all);
		drawing.marks.push({
			kind: 'track',
			x: n(plot.x),
			y: n(plot.y),
			width: n(plot.width),
			height: n(plot.height),
			heads: Array.from({ length: weeks }, (_, i) => `Week to ${shortDate(toDate(toDay(end) - 7 * (weeks - 1 - i)))}`),
			lines: all.map(({ name, color, ranks, counts }) => ({
				name,
				color,
				at: ranks.map((rank) => (rank === null ? null : y(rank))),
				says: ranks.map((rank, i) =>
					rank === null
						? null
						: `${rank >= LAST ? 'Below 10th' : ordinal(rank)}${counts[i] == null ? '' : `, ${formatCount(counts[i]!)}`}`
				)
			}))
		});
		const lines = [...all]
			.reverse()
			.map((plugin) => {
				const d = plugin.ranks
					.map((rank, i) => {
						if (rank === null) return '';
						const before = plugin.ranks[i - 1];
						if (!before) return `M${x(i)} ${y(rank)}`;
						return `C${x(i - 0.5)} ${y(before)} ${x(i - 0.5)} ${y(rank)} ${x(i)} ${y(rank)}`;
					})
					.join('');
				return fade(
					`<path d="${d}" fill="none" stroke="${plugin.color}" stroke-width="${n(px(5))}" stroke-linecap="round"/>`,
					faded(plugin)
				);
			})
			.join('');
		const left = Array.from({ length: LAST }, (_, i) =>
			text(drawing.edge, y(i + 1) + small() * 0.35, i + 1 < LAST ? `${i + 1}` : `${LAST}+`, {
				size: small(),
				fill: FAINT
			})
		).join('');
		const right = all
			.map((plugin) => {
				const [at, middle] = [plot.x + plot.width + px(14), y(plugin.place)];
				const both = row > usual() * 2.1;
				return fade(
					`<circle cx="${n(at + px(6))}" cy="${middle}" r="${n(px(6))}" fill="${plugin.color}"/>` +
						text(at + px(20), middle + (both ? -2 : usual() * 0.35), shorten(plugin.name, names - px(36), usual()), {
							size: usual()
						}) +
						(both
							? text(at + px(20), middle + small() * 1.05, formatCount(plugin.week), { size: small(), fill: FAINT })
							: ''),
					faded(plugin),
					0.35
				);
			})
			.join('');
		return `${left}${lines}${right}`;
	};
}

const SHIFT_COLORS: Record<Shift, string> = { higher: GREEN, lower: ORANGE, same: TOGETHER };
/** InUse.svelte: places by downloads at the left and by use at the right */
export function pageUse({ plugins, vaults }: InUse, range: UseRange): Draw {
	return (whole) => {
		const places = placesByUse(plugins, range);
		const all = focused(
			plugins.map(({ name, id, downloads, vaults }, i) => ({
				id,
				name: readable(name) || id,
				downloads,
				used: vaults[range],
				from: i,
				to: places[i],
				main: i === climberOf(places),
				color: SHIFT_COLORS[shiftOf(i, places[i])]
			}))
		);
		const key = drawing.focus
			? []
			: SHIFTS.map(({ id, label }, i) => ({ id, name: label, color: tint(i, SHIFT_COLORS[id], label) }));
		const edge = drawing.calm ? drawing.edge : MARGIN;
		const [drawnKey, rest] = drawing.calm ? keyed(key, whole) : ['', whole];
		const row = Math.min(px(34), (rest.height - 12) / (all.length + 1));
		const size = Math.min(usual(), row * (drawing.calm ? 0.78 : 0.92));
		const names = Math.min(px(250), drawing.width * 0.34);
		const [left, right] = [edge + names, drawing.width - edge - names];
		const y = (place: number) => n(rest.y + (place + 1.5) * row);
		const faded = fading(all);
		const heads =
			text(edge, rest.y + row * 0.6, 'Downloads, last year', { size: size * 0.86, fill: FAINT }) +
			text(drawing.width - edge, rest.y + row * 0.6, 'Vaults with it turned on', {
				size: size * 0.86,
				fill: FAINT,
				anchor: 'end'
			});
		spots(
			all.flatMap(({ name, downloads, used, from, to }): Spot[] => {
				const says = `${formatCount(downloads)} downloads, in ${formatCount(used)} of ${formatCount(vaults[range])} vaults`;
				return [
					[edge, y(from) - row / 2, names, row, name, says],
					[right, y(to) - row / 2, names, row, name, says]
				];
			})
		);
		const drawn = all.map(({ id, name, downloads, used, from, to, color }) => {
			const at = SHIFTS.findIndex((shift) => shift.id === shiftOf(from, to));
			const ink = drawing.focus ? color : (drawing.colors[at] ?? color);
			const [count, share] = [downloadsText(downloads), shareText(used, vaults[range])];
			const words = (value: string, taken: string) => shorten(value, names - textWidth(taken, size) - size * 1.6, size);
			const [start, end, bend] = [left, right, (right - left) * 0.45];
			return fade(
				text(edge, y(from) + size * 0.35, count, { size, fill: FAINT }) +
					text(left - size * 0.5, y(from) + size * 0.35, words(name, count), { size, anchor: 'end' }) +
					stroke(`M${n(start)} ${y(from)}C${n(start + bend)} ${y(from)} ${n(end - bend)} ${y(to)} ${n(end)} ${y(to)}`, ink, px(2.5)) +
					text(right + size * 0.5, y(to) + size * 0.35, words(name, share), { size }) +
					text(drawing.width - edge, y(to) + size * 0.35, share, { size, fill: FAINT, anchor: 'end' }),
				faded({ id, name })
			);
		});
		return drawnKey + heads + drawn.join('');
	};
}

const RING = '#8a8a94';
/** TwoByTwoChart.svelte */
export function pageTwoByTwo(chart: TwoByTwoChart<NamedPlugin>, self?: string, hide = new Set<string>()): Draw {
	const GROUPS = [COLORS[0], COLORS[2], COLORS[1], RING];
	return (box) => {
		const groups = chart.groups.map((name, i) => ({
			name,
			color: GROUPS[i] ?? RING,
			shape: (i > 2 ? 'ring' : 'dot') as KeyItem['shape']
		}));
		const inKey = groups.filter((_, i) => !hide.has(`${i}`));
		const lone = drawing.focus && !!self;
		const [drawnKey, rest] = groups.length > 1 && !lone ? keyed(inKey, box, chart.key) : ['', box];
		const size = usual();
		const ends = [`← ${chart.x.low}`, `↓ ${chart.y.low}`, `${chart.x.high} →`];
		const [edge, width] = [drawing.edge, drawing.width - 2 * drawing.edge];
		// On a phone the words below take two rows
		const oneRow = ends.reduce((sum, words) => sum + textWidth(words, size), 0) + 60 < width;
		const foot = size * (oneRow ? 1.6 : 3);
		const plot = { x: edge, y: rest.y + size * 1.7, width, height: rest.height - size * 1.7 - foot };
		const wide = drawing.width >= 800;
		const unit = px(1);
		const words = wide ? 7 : 6.6;
		const shown = chart.plugins
			.filter(({ id, group }) => id === self || !hide.has(`${group}`))
			.map((plugin) => ({ ...plugin, name: readable(plugin.name) || plugin.id }))
			.sort((a, b) => Number(b.id === self) - Number(a.id === self));
		const { placed, corners } = placeNames(shown, chart.corners, {
			width: plot.width / unit,
			height: plot.height / unit,
			letter: words,
			step: wide ? 19 : 15,
			described: wide
		});
		const faded = fading(shown);
		const dots = shown.map((plugin) => {
			const { dx, dy, name } = placed.get(plugin.id)!;
			const cx = plot.x + (plugin.x / 10 - 0.05) * plot.width + dx * unit;
			const cy = plot.y + (1.05 - plugin.y / 10) * plot.height + dy * unit;
			return { ...plugin, cx, cy, label: name, r: px(wide ? 7 : 6) };
		});
		spots(
			dots.map(({ cx, cy, r, name, x, y }) => [
				cx - r,
				cy - r,
				2 * r,
				2 * r,
				name,
				`${chart.x.name}: ${x} of 10, ${chart.y.name}: ${y} of 10`
			])
		);
		const [cx, cy] = [plot.x + plot.width / 2, plot.y + plot.height / 2];
		const at = plot.y + plot.height + size * 1.3;
		const words3 = oneRow
			? [
					text(plot.x, at, ends[0], { size }),
					text(cx, at, ends[1], { size, anchor: 'middle' }),
					text(plot.x + plot.width, at, ends[2], { size, anchor: 'end' })
				]
			: [
					text(cx, at, ends[1], { size, anchor: 'middle' }),
					text(plot.x, at + size * 1.4, shorten(ends[0], width / 2 - 10, size), { size }),
					text(plot.x + plot.width, at + size * 1.4, shorten(ends[2], width / 2 - 10, size), { size, anchor: 'end' })
				];
		return (
			drawnKey +
			text(cx, rest.y + size * 1.05, `↑ ${chart.y.high}`, { size, anchor: 'middle' }) +
			`<rect x="${n(plot.x)}" y="${n(plot.y)}" width="${n(plot.width)}" height="${n(plot.height)}" rx="${n(px(8))}" fill="none" stroke="#fff" stroke-opacity="0.14" stroke-width="1.4"/>` +
			line(
				`M${n(cx)} ${n(plot.y)}V${n(plot.y + plot.height)}M${n(plot.x)} ${n(cy)}H${n(plot.x + plot.width)}`,
				0.14,
				2.8
			) +
			chart.corners
				.map(([name, about], i) => {
					const y = plot.y + corners[i] * unit + small();
					const style = { size: small(), fill: FAINT, anchor: i % 2 ? ('end' as const) : ('start' as const) };
					const x = i % 2 ? plot.x + plot.width - px(10) : plot.x + px(10);
					return (
						text(x, y, shorten(name, plot.width * 0.44, small(), 'Bold'), { ...style, weight: 'Bold' }) +
						(wide ? text(x, y + small() * 1.35, shorten(about, plot.width * 0.44, small()), style) : '')
					);
				})
				.join('') +
			dots
				.map((dot) => {
					const color = lone && dot.id !== self ? GRAY : (GROUPS[dot.group] ?? RING);
					const place = `cx="${n(dot.cx)}" cy="${n(dot.cy)}"`;
					return fade(
						(dot.group > 2 && !lone
							? `<circle ${place} r="${n(dot.r * 0.8)}" fill="${NIGHT}" stroke="${RING}" stroke-width="${n(dot.r * 0.5)}"/>`
							: `<circle ${place} r="${n(dot.r)}" fill="${lone && dot.id === self ? GREEN : color}" stroke="${NIGHT}" stroke-width="2.8"/>`) +
							(dot.id === self
								? `<circle ${place} r="${n(dot.r + px(3))}" fill="none" stroke="${INK}" stroke-width="${n(px(2))}"/>`
								: ''),
						faded(dot),
						0.3
					);
				})
				.join('') +
			dots
				.map((dot) => {
					if (!dot.label) return '';
					const { shift, x, y } = dot.label;
					const own = dot.id === self ? Math.sign(x) * px(5) : 0;
					const long = textWidth(dot.name, small());
					return fade(
						text(dot.cx + x * unit + own - shift * long, dot.cy + y * unit + small() * 0.35, dot.name, {
							size: small(),
							halo: true
						}),
						faded(dot),
						0.4
					);
				})
				.join('') +
			words3.join('')
		);
	};
}
