/** The charts of link pictures. They show the same numbers as the ones on the pages, with fewer words. */
import { bridge, outline, placeLabel, stack, type Band, type Layer } from '$lib/bands';
import { dateTicks, formatCompact, formatCount, formatDate, valueTicks, type DateTick } from '$lib/downloads/axis';
import { toDate, toDay } from '$lib/downloads/series';
import type { TilePlace } from '$lib/page-data';
import { FADED, drawing, fading, isChosen, tint } from './drawing';
import { COLORS, FAINT, GREEN, INK, MARGIN, NIGHT, ORANGE, SOFT, shorten, text, textWidth, type Box } from './draw';

export type Values = Array<number | null>;
const n = (value: number) => +value.toFixed(1);

/** Type in a calm chart is smaller, and only its title is bold */
export const type = (size: number) => (drawing.calm ? Math.round(size * (drawing.width < 800 ? 0.84 : 0.76)) : size);
const strongType = () => (drawing.calm ? 'Medium' : 'Bold') as 'Medium' | 'Bold';
export const GRAY = '#6b7080';
/** What stands behind the named bands and lines on our pages. The looks turn it into the page's gray. */
export const OTHERS = '#5b6072';
/** Lines in the background: 400 of the site's zinc in light mode, 500 in dark */
const QUIET = '#71717d';

/** Moves a calm chart in from the edges, with room at the left for the numbers of its scale */
export function inset(box: Box, labels: string[] = []): Box {
	const numbers = labels.length ? Math.max(...labels.map((label) => textWidth(label, type(22)))) + 14 : 0;
	return { ...box, x: drawing.edge + numbers, width: drawing.width - 2 * drawing.edge - numbers };
}

/** In a chart with one color, that color goes to what was chosen, or else to what the chart is about */
export function focused<T extends { name: string; id?: string; color: string; main?: boolean }>(all: T[]): T[] {
	if (!drawing.focus || all.length < 2) return all;
	const chosen = all.filter(({ name, id }) => isChosen(name, id));
	const leads = chosen.length ? chosen : [all.find(({ main }) => main) ?? all[0]];
	return all.map((one) => ({
		...one,
		main: leads.includes(one),
		color: !leads.includes(one) ? GRAY : leads.length > 1 ? one.color : GREEN
	}));
}

/** One drawing for link pictures, and the page's own chart for embeds. Known only once it is drawn. */
export const onPage =
	(page: (box: Box) => string, picture: (box: Box) => string) =>
	(box: Box): string =>
		(drawing.calm ? page : picture)(box);

/** A pixel of a chart on our pages, in the units of a calm drawing */
export const px = (value: number) => value * (drawing.width < 800 ? 1.5 : 1.4);

let ids = 0;
/** For gradients, which need a name of their own within a picture */
const newId = () => `g${(ids = (ids + 1) % 1e6)}`;

/** Room below a chart for its dates */
export const DATES = 50;

export interface DateSpan {
	from: string;
	to: string;
	/** For an axis that counts something other than dates: its marks, and what to call a point */
	ticks?: DateTick[];
	name?: (date: string) => string;
}

/** Dates along the bottom, spread so that none touch */
function dateAxis({ from, to, ticks = dateTicks(from, to) }: DateSpan, plot: Box): string {
	const span = Math.max(1, toDay(to) - toDay(from));
	let edge = -Infinity;
	return ticks
		.map(({ date, label }) => {
			const width = textWidth(label, type(23));
			const x = plot.x + ((toDay(date) - toDay(from)) / span) * plot.width;
			const left = Math.min(drawing.width - 16 - width, Math.max(16, x - width / 2));
			if (left < edge + 34 || Math.abs(left + width / 2 - x) > width) return '';
			edge = left + width;
			return text(left, plot.y + plot.height + 34, label, {
				size: type(23),
				fill: FAINT
			});
		})
		.join('');
}

export function grid(max: number, plot: Box, format: (value: number) => string, step = 1): string {
	return scaleLines(
		valueTicks(max, step).map((value) => [value, format(value)]),
		max,
		plot
	);
}

/** Drawn over the chart, so that no line runs through a number */
export const scaleLines = (ticks: Array<[at: number, label: string]>, max: number, plot: Box): string =>
	ticks
		.map(([at, label]) => {
			const y = plot.y + plot.height * (1 - at / max);
			if (drawing.calm)
				return (
					`<path d="M${n(plot.x)} ${n(y)}H${n(plot.x + plot.width)}" stroke="#fff" stroke-opacity="0.1" stroke-width="1.4"/>` +
					text(plot.x - 14, y + type(22) * 0.35, label, { size: type(22), fill: FAINT, anchor: 'end' })
				);
			return (
				`<path d="M0 ${n(y)}H${drawing.width}" stroke="#fff" stroke-opacity="0.09"/>` +
				text(20, y - 8, label, { size: 22, fill: SOFT, halo: true })
			);
		})
		.join('');

export const baseline = (plot: Box) =>
	drawing.calm
		? `<path d="M${n(plot.x)} ${n(plot.y + plot.height)}H${n(plot.x + plot.width)}" stroke="#fff" stroke-opacity="0.4" stroke-width="1.4"/>`
		: `<path d="M0 ${n(plot.y + plot.height)}H${drawing.width}" stroke="#fff" stroke-opacity="0.28" stroke-width="2"/>`;

/** Words below a calm chart, where the outer ones keep to its edges and none touch */
export function wordsBelow(all: Array<[x: number, label: string]>, plot: Box, down = 34): string {
	const size = type(22);
	let edge = -Infinity;
	return all
		.map(([x, label]) => {
			const width = textWidth(label, size);
			const at = (x - plot.x) / plot.width;
			const left =
				at > 0.94 ? Math.min(x - width / 2, plot.x + plot.width - width) : at < 0.04 ? plot.x : x - width / 2;
			if (left < edge + 14) return '';
			edge = left + width;
			return text(left, plot.y + plot.height + (down * size) / 18, label, { size, fill: FAINT });
		})
		.join('');
}

export interface Frame {
	/** Where the first and the last value stand. Each value has the middle of a column of its own. */
	middle: Box;
	/** Lines that go behind the chart */
	under: string;
	/** The bottom line and the dates */
	over: string;
}
/** What every chart with dates has on our pages (ChartFrame.svelte): a line at each new year, and dates */
export function frameOf(
	plot: Box,
	count: number,
	{ from, to, ticks: marks = dateTicks(from, to) }: DateSpan,
	{
		split = false,
		edges = false,
		labels
	}: { split?: boolean; edges?: boolean; labels?: Array<[index: number, label: string]> } = {}
): Frame {
	const slot = edges ? 0 : plot.width / Math.max(1, count);
	const middle = { ...plot, x: plot.x + slot / 2, width: plot.width - slot };
	const span = Math.max(1, toDay(to) - toDay(from));
	const ticks = labels
		? labels.map(([index, label]) => ({
				date: '',
				label,
				x: middle.x + (index / Math.max(1, count - 1)) * middle.width
			}))
		: marks.map(({ date, label }) => ({
				date,
				label,
				x: middle.x + ((toDay(date) - toDay(from)) / span) * middle.width
			}));
	const center = plot.x + plot.width / 2;
	const near = plot.width * 0.04;
	const lines = [
		...ticks
			.filter(({ date, x }) => date.endsWith('-01-01') && x > plot.x + near && !(split && Math.abs(x - center) <= near))
			.map(({ x }) => x),
		...(split ? [center] : [])
	];
	return {
		middle,
		under: lines
			.map(
				(x) =>
					`<path d="M${n(x)} ${n(plot.y)}V${n(plot.y + plot.height)}" stroke="#fff" stroke-opacity="0.2" stroke-width="1.4"/>`
			)
			.join(''),
		over:
			baseline(plot) +
			wordsBelow(
				ticks.map(({ x, label }) => [x, label]),
				plot
			)
	};
}

/** Unbroken stretches of a line, as points */
export function stretches(values: Values, plot: Box, max: number, scale = (value: number) => value, leaves = false) {
	const found: Array<Array<[number, number]>> = [];
	let open: Array<[number, number]> | null = null;
	values.forEach((value, i) => {
		const isAbove = (at: number) => values[at] == null || scale(values[at]!) > max;
		// A line that leaves the chart at the top stops there, and doesn't run along its edge
		if (value === null || (leaves && isAbove(i) && isAbove(i - 1) && isAbove(i + 1))) {
			open = null;
			return;
		}
		if (!open) found.push((open = []));
		const share = Math.min(1.04, scale(value) / max);
		open.push([n(plot.x + (i / Math.max(1, values.length - 1)) * plot.width), n(plot.y + plot.height * (1 - share))]);
	});
	return found;
}
export const join = (points: Array<[number, number]>) => points.map(([x, y]) => `${x} ${y}`).join('L');

/** A line with its glow */
export const stroke = (d: string, color: string, width: number) =>
	(drawing.glow
		? `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="${n(width * 3.4)}" stroke-linejoin="round" stroke-linecap="round"/>`
		: '') +
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linejoin="round" stroke-linecap="round"/>`;

/** One plugin's downloads as a lit mountain from edge to edge */
export function mountain(
	values: Values,
	dates: DateSpan,
	{ color: usual = GREEN, cut = [] as number[], marks = [] as number[], format = formatCount } = {}
) {
	return (box: Box): string => {
		const color = tint(0, usual);
		const counted = values.map((value, i) => (cut.includes(i) ? 0 : (value ?? 0)));
		const max = Math.max(1, ...counted) * 1.06;
		const plot = {
			...(drawing.calm ? inset(box, valueTicks(max, 1).map(formatCompact)) : box),
			height: box.height - DATES
		};
		const id = newId();
		track(plot, dates, [{ name: '', color, values, format }], (value) => value / max);
		const shapes = stretches(values, plot, max).map((points) => {
			const line = join(points);
			const floor = plot.y + plot.height;
			return (
				`<path d="M${line}L${points[points.length - 1][0]} ${floor}L${points[0][0]} ${floor}Z" fill="url(#${id})"/>` +
				stroke(`M${line}`, color, drawing.calm ? 2.8 : 5)
			);
		});
		const ticks = marks
			.map((at) => {
				const x = plot.x + at * plot.width;
				return `<rect x="${n(x - 2)}" y="${n(plot.y + plot.height - 9)}" width="4" height="18" rx="2" fill="${ORANGE}"/>`;
			})
			.join('');
		return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${drawing.calm ? 0.16 : 0.55}"/><stop offset="1" stop-color="${color}" stop-opacity="${drawing.calm ? 0.16 : 0.06}"/></linearGradient></defs>${shapes.join('')}${grid(max, plot, formatCompact)}${baseline(plot)}${ticks}${dateAxis(dates, plot)}`;
	};
}

export interface NamedLine {
	id?: string;
	name: string;
	color: string;
	values: Values;
	/** Points with a one-day jump, which would flatten every other line */
	cut?: number[];
	/** Drawn on top, and thicker */
	main?: boolean;
	/** After the name, such as "12×" */
	note?: string;
	/** Pixels on our pages, where it isn't the usual 2 */
	width?: number;
}

export const fade = (drawn: string, faded: boolean, to = FADED) =>
	faded && drawn ? `<g opacity="${to}">${drawn}</g>` : drawn;

/** Notes where every value stands, for a page that answers when someone points at it */
export function track(
	plot: Box,
	{ from, to, name }: DateSpan,
	all: Array<{ name: string; color: string; values: Values; format: (value: number) => string }>,
	share: (value: number) => number,
	headOf?: (index: number) => string
) {
	const count = Math.max(0, ...all.map(({ values }) => values.length));
	if (count < 2) return;
	const step = (toDay(to) - toDay(from)) / (count - 1);
	drawing.marks.push({
		kind: 'track',
		x: n(plot.x),
		y: n(plot.y),
		width: n(plot.width),
		height: n(plot.height),
		heads: Array.from({ length: count }, (_, i) => {
			if (headOf) return headOf(i);
			const date = toDate(Math.round(toDay(from) + i * step));
			if (name) return name(date);
			return step > 25
				? formatDate(date, { month: 'long', year: 'numeric' })
				: `${step > 5 && step < 9 ? 'Week to ' : ''}${formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' })}`;
		}),
		lines: all.map(({ name, color, values, format }) => ({
			name,
			color,
			at: values.map((value) => (value === null ? null : n(plot.y + plot.height * (1 - Math.min(1.04, share(value)))))),
			says: values.map((value) => (value === null ? null : format(value)))
		}))
	});
}

/** Several lines, each named at its end */
export function lines(
	all: NamedLine[],
	dates: DateSpan,
	{
		format = formatCompact,
		step = 1,
		/** For ranks and other scales where a value isn't its own height */
		scale = (value: number) => value,
		max: top = undefined as number | undefined,
		ticks = undefined as Array<[at: number, label: string]> | undefined,
		/** The value in words, when that is not what stands beside the scale */
		say = undefined as ((value: number) => string) | undefined,
		/** The rest is only for calm charts, which have what the page has */
		page = {} as {
			/** Room above the highest value */
			headroom?: number;
			/** What stands above the first and the second half */
			split?: [before: string, now: string];
			/** Gray lines behind the others, with one name for all of them */
			quiet?: { name: string; lines: Values[] };
			/** A value with a dashed line, and a moment from 0 to 1 with one */
			dashed?: number;
			marked?: number;
			/** The first and the last value stand on the edges */
			edges?: boolean;
			labels?: Array<[index: number, label: string]>;
			round?: boolean;
			/** What stands above the values of one step, in place of its date */
			heads?: (index: number) => string;
			/** The line that goes on above the chart, from which point, and how far */
			leaves?: { id: string; at: number; reaches: number };
		}
	} = {}
) {
	/** Thin lines with a key above them, or with names at their ends where only one line has a color */
	const calmLines = (shown: NamedLine[], box: Box): string => {
		const { headroom = 1.05, split, quiet, dashed, marked, edges, labels, round, heads, leaves } = page;
		const faded = fading(shown);
		const highest = Math.max(
			step,
			...shown.flatMap(({ values, cut = [] }) =>
				values.map((value, i) => (value === null || cut.includes(i) ? 0 : scale(value)))
			),
			...(quiet?.lines ?? []).flatMap((values) => values.map((value) => (value === null ? 0 : scale(value))))
		);
		const max = top ?? highest * headroom;
		const marks = ticks ?? valueTicks(max, step).map((value): [number, string] => [value, format(value)]);
		const keyed = drawing.focus
			? []
			: [
					...shown.map(({ id, name, color, note }) => ({ id, name: note ? `${name}${note}` : name, color })),
					...(quiet ? [{ name: quiet.name, color: QUIET }] : [])
				];
		const key = keyed.length > 1 ? keyHeight(keyed) + 6 : 0;
		const size = type(26);
		const above = split ? size + 14 : 0;
		const label = ({ name }: NamedLine) => shorten(name, drawing.width * 0.24, size);
		const names =
			drawing.focus && shown.length > 1 ? Math.max(...shown.map((line) => textWidth(label(line), size))) + 12 : 0;
		const inner = inset(
			box,
			marks.map(([, words]) => words)
		);
		const plot = {
			...inner,
			y: box.y + key + above,
			width: inner.width - names,
			height: box.height - DATES - key - above
		};
		const count = Math.max(1, ...shown.map(({ values }) => values.length));
		const { middle, under, over } = frameOf(plot, count, dates, { split: !!split, edges, labels });
		track(
			middle,
			dates,
			shown.map((line) => ({ ...line, format: say ?? (format === formatCompact ? formatCount : format) })),
			(value) => scale(value) / max,
			heads
		);
		const gray = (quiet?.lines ?? [])
			.flatMap((values) => stretches(values, middle, max, scale))
			.map((points) => fade(stroke(`M${join(points)}`, QUIET, px(1)), true, 0.6))
			.join('');
		const y = (value: number) => n(plot.y + plot.height * (1 - value / max));
		const guides =
			(dashed === undefined
				? ''
				: `<path d="M${n(plot.x)} ${y(dashed)}H${n(plot.x + plot.width)}" stroke="#fff" stroke-opacity="0.5" stroke-width="1.4" stroke-dasharray="4 6"/>`) +
			(marked === undefined
				? ''
				: `<path d="M${n(middle.x + marked * middle.width)} ${n(plot.y)}V${n(plot.y + plot.height)}" stroke="#fff" stroke-opacity="0.5" stroke-width="1.4" stroke-dasharray="6 6"/>`);
		const drawn = [...shown]
			.reverse()
			.sort((a, b) => Number(!!a.main) - Number(!!b.main))
			.map((line) =>
				fade(
					stretches(line.values, middle, max, scale, top !== undefined)
						.map((points) =>
							stroke(`M${join(points)}`, line.color, drawing.focus ? (line.main ? 3.6 : 1.8) : px(line.width ?? 2))
						)
						.join(''),
					faded(line) && !drawing.focus
				)
			)
			.join('');
		// Names that would touch are left out. Pointing at the chart still tells them.
		const taken: number[] = [];
		const words = !names
			? ''
			: [...shown]
					.sort((a, b) => Number(!!b.main) - Number(!!a.main))
					.map((line) => {
						const last = line.values.findLast((value) => value !== null)!;
						const y = plot.y + plot.height * (1 - Math.min(1, scale(last) / max));
						if (taken.some((other) => Math.abs(other - y) < size * 1.1)) return '';
						taken.push(y);
						return text(plot.x + plot.width + 12, y + size * 0.35, label(line), {
							size,
							weight: line.main ? 'Bold' : 'Medium',
							fill: line.main ? line.color : FAINT
						});
					})
					.join('');
		const leaver = leaves && shown.find(({ id }) => id === leaves.id);
		const beyond = () => {
			const x = middle.x + (leaves!.at / Math.max(1, count - 1)) * middle.width;
			const right = leaves!.at < count / 2;
			const small = type(22);
			const far = ` to ${formatCompact(leaves!.reaches)} ↑`;
			const words = `${shorten(leaver!.name, plot.width * 0.45 - textWidth(far, small), small)}${far}`;
			const from = right ? x + px(10) : x - px(24) - textWidth(words, small);
			return (
				`<circle cx="${n(from + px(4))}" cy="${n(plot.y + small * 0.75)}" r="${n(px(4))}" fill="${leaver!.color}"/>` +
				text(from + px(14), plot.y + small * 1.1, words, { size: small })
			);
		};
		const halves = (split ?? [])
			.map((words, i) =>
				text(plot.x + (i * plot.width) / 2 + (i ? 12 : 0), plot.y - 12, words, {
					size: type(22),
					fill: i ? INK : FAINT
				})
			)
			.join('');
		return `${key ? placeKey(keyed, box, '', round) : ''}${halves}${under}${scaleLines(marks, max, plot)}${guides}${gray}${drawn}${over}${words}${leaver ? beyond() : ''}`;
	};
	return (box: Box): string => {
		const shown = focused(all.filter(({ values }) => values.some((value) => value !== null))).map((line, i) => ({
			...line,
			color: tint(i, line.color, line.name)
		}));
		const faded = fading(shown);
		const strong = (line: NamedLine) => !!line.main || isChosen(line.name, line.id);
		if (drawing.calm) return calmLines(shown, box);
		// A narrow picture keeps most of its width for the lines
		const room = Math.min(290, drawing.width * 0.34);
		// A long name is cut before its note is
		const label = ({ name, note }: NamedLine) =>
			note
				? `${shorten(name, room - 10 - textWidth(note, 26, 'Bold'), 26, 'Bold')}  ${note}`
				: shorten(name, room, 26, 'Bold');
		const names = Math.max(0, ...shown.map((line) => textWidth(label(line), 26, 'Bold')));
		const plot = {
			x: 0,
			y: box.y,
			width: drawing.width - names - 58,
			height: box.height - DATES
		};
		const highest = Math.max(
			step,
			...shown.flatMap(({ values, cut = [] }) =>
				values.map((value, i) => (value === null || cut.includes(i) ? 0 : scale(value)))
			)
		);
		const max = top ?? highest * 1.06;
		track(
			plot,
			dates,
			shown.map((line) => ({ ...line, format: say ?? (format === formatCompact ? formatCount : format) })),
			(value) => scale(value) / max
		);

		const order = [...shown].sort(
			(a, b) => Number(faded(b)) - Number(faded(a)) || Number(strong(a)) - Number(strong(b))
		);
		const drawn = order
			.map((line) => {
				const paths = stretches(line.values, plot, max, scale, top !== undefined)
					.map((points) => stroke(`M${join(points)}`, line.color, strong(line) ? 7 : 4.5))
					.join('');
				return fade(paths, faded(line));
			})
			.join('');

		// Names stand at the height where their lines end, pushed apart where they would touch
		const gap = Math.min(34, plot.height / Math.max(1, shown.length));
		const ends = shown
			.map((line) => {
				const last = line.values.findLast((value) => value !== null)!;
				// Where the line leaves the chart at the top, if it does
				const above = scale(last) > max ? line.values.findIndex((value) => value !== null && scale(value) > max) : -1;
				const at = (above < 0 ? line.values.lastIndexOf(last) : above) / Math.max(1, line.values.length - 1);
				return {
					line,
					at: plot.x + at * plot.width,
					end: plot.y + plot.height * (1 - Math.min(1, scale(last) / max)),
					y: 0
				};
			})
			.sort((a, b) => a.end - b.end);
		ends.forEach((end, i) => (end.y = Math.max(end.end, i ? ends[i - 1].y + gap : plot.y + 8)));
		for (let i = ends.length - 1; i >= 0; i--) {
			ends[i].y = Math.min(ends[i].y, i === ends.length - 1 ? plot.y + plot.height - 6 : ends[i + 1].y - gap);
		}
		const words = ends
			.map(({ line, at: x, end, y }) => {
				const at = plot.x + plot.width;
				return fade(
					// A line that ends early is led on to its name
					(x < at - 1
						? `<path d="M${n(x)} ${n(end)}H${n(at)}" stroke="${line.color}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>`
						: '') +
						`<circle cx="${n(x)}" cy="${n(end)}" r="${line.main ? 9 : 7}" fill="${line.color}" stroke="${NIGHT}" stroke-width="3"/>` +
						(Math.abs(y - end) > 6
							? `<path d="M${n(at + 9)} ${n(end)}L${n(at + 24)} ${n(y)}" stroke="${line.color}" stroke-opacity="0.6" stroke-width="2" fill="none"/>`
							: '') +
						text(at + 30, y + 9, label(line), {
							size: 26,
							weight: 'Bold',
							fill: line.color,
							halo: true
						}),
					faded(line),
					0.45
				);
			})
			.join('');
		const scales = ticks ? scaleLines(ticks, max, plot) : grid(max, plot, format, step);
		return `${baseline(plot)}${drawn}${drawn ? scales : ''}${words}${dateAxis(dates, plot)}`;
	};
}

/** Bars from edge to edge, some of them in orange */
export function bars(
	values: Values,
	{
		dates,
		labels,
		color: usual = COLORS[0],
		highlight = [] as number[],
		highlightColor = ORANGE,
		names,
		pale = [] as number[],
		cut = [] as number[],
		marks = [] as number[]
	}: {
		dates?: DateSpan;
		/** Under single bars, in place of dates */
		labels?: Array<[index: number, label: string]>;
		color?: string;
		highlight?: number[];
		highlightColor?: string;
		/** Bars that show an estimate */
		pale?: number[];
		/** Bars with a one-day jump, which would flatten all others */
		cut?: number[];
		/** Moments to mark at the bottom, from 0 to 1 */
		marks?: number[];
		/** What each bar is, for someone who points at it */
		names?: string[];
	}
) {
	return (box: Box): string => {
		const color = tint(0, drawing.focus && highlight.length ? GRAY : usual);
		const edge = Math.min(MARGIN, drawing.width * 0.05);
		const max = Math.max(1, ...values.map((value, i) => (cut.includes(i) ? 0 : (value ?? 0)))) * 1.04;
		const across = drawing.calm
			? inset(box, valueTicks(max, 1).map(formatCompact))
			: { x: edge, width: drawing.width - 2 * edge };
		const plot = { x: across.x, y: box.y, width: across.width, height: box.height - DATES };
		const slot = plot.width / values.length;
		const drawn = values
			.map((value, i) => {
				if (!value) return '';
				const height = Math.max(3, Math.min(1.04, value / max) * plot.height);
				const lit = highlight.includes(i);
				return `<rect x="${n(plot.x + i * slot + slot * 0.1)}" y="${n(plot.y + plot.height - height)}" width="${n(slot * 0.8)}" height="${n(height)}" rx="${n(Math.min(6, slot * 0.18) * drawing.round)}" fill="${lit ? (drawing.focus ? GREEN : highlightColor) : color}"${pale.includes(i) ? ' fill-opacity="0.4"' : ''}/>`;
			})
			.join('');
		if (dates) {
			const middle = { ...plot, x: plot.x + slot / 2, width: plot.width - slot };
			track(middle, dates, [{ name: '', color, values, format: formatCount }], (value) => value / max);
		} else {
			const named = new Map(labels);
			drawing.marks.push({
				kind: 'spots',
				spots: values.map((value, i) => [
					n(plot.x + i * slot),
					n(plot.y),
					n(slot),
					n(plot.height),
					names?.[i] ?? named.get(i) ?? '',
					value === null ? 'Not counted' : formatCount(value)
				])
			});
		}
		const ticks = marks
			.map(
				(at) =>
					`<rect x="${n(plot.x + slot / 2 + at * (plot.width - slot) - 2)}" y="${n(plot.y + plot.height + 3)}" width="4" height="9" rx="2" fill="${ORANGE}"/>`
			)
			.join('');
		let edgeOfLabel = -Infinity;
		const words = (labels ?? [])
			.filter(([i, label]) => {
				const half = textWidth(label, type(23)) / 2;
				const x = plot.x + (i + 0.5) * slot;
				if (x - half < edgeOfLabel + 14) return false;
				edgeOfLabel = x + half;
				return true;
			})
			.map(([i, label]) =>
				text(plot.x + (i + 0.5) * slot, plot.y + plot.height + 34, label, {
					size: type(23),
					fill: FAINT,
					anchor: 'middle'
				})
			)
			.join('');
		return `${grid(max, plot, formatCompact)}${drawn}${baseline(plot)}${ticks}${dates ? dateAxis(dates, plot) : words}`;
	};
}

export interface CardTile {
	id?: string;
	name: string;
	note: string;
	/** null is gray */
	change: number | null;
	value: number;
}

const STEPS: Array<[from: number, up: string, down: string]> = [
	[0, '#0b3b30', '#4a2412'],
	[0.05, '#0a5742', '#7a3110'],
	[0.15, '#07805d', '#b4440f'],
	[0.3, '#0aa678', '#e2590f']
];
const toneOf = (change: number | null, reach: number) => {
	if (change === null || Math.round(change * 100) === 0) return '#3f4354';
	const [, up, down] = STEPS.findLast(([from]) => Math.abs(change) / reach >= from)!;
	return change > 0 ? up : down;
};

/** Tiles sized by a number, cut so that they stay close to squares */
export function layTiles(values: number[], box: Box): Box[] {
	const total = values.reduce((sum, value) => sum + value, 0) || 1;
	const unit = (box.width * box.height) / total;
	const placed: Box[] = [];
	let { x, y, width, height } = box;
	for (let start = 0; start < values.length; ) {
		const side = Math.min(width, height);
		const area = (end: number) => values.slice(start, end).reduce((sum, value) => sum + value * unit, 0);
		const worst = (end: number) => {
			const depth = area(end) / side;
			return Math.max(
				...values.slice(start, end).map((value) => Math.max((value * unit) / depth ** 2, depth ** 2 / (value * unit)))
			);
		};
		let end = start + 1;
		while (end < values.length && worst(end + 1) <= worst(end)) end++;
		const depth = area(end) / side;
		let offset = 0;
		for (const value of values.slice(start, end)) {
			const length = (value * unit) / depth;
			placed.push(
				width >= height
					? { x, y: y + offset, width: depth, height: length }
					: { x: x + offset, y, width: length, height: depth }
			);
			offset += length;
		}
		if (width >= height) [x, width] = [x + depth, width - depth];
		else [y, height] = [y + depth, height - depth];
		start = end;
	}
	return placed;
}

/** Words on a tile stay light in light colors as well, because the tile is dark */
const ON_TILE = '#fafafb';

function tile({ name, note, change }: CardTile, { x, y, width, height }: Box, reach: number, tone?: string): string {
	const spots = drawing.marks.find((mark) => mark.kind === 'spots');
	const spot: [number, number, number, number, string, string] = [n(x), n(y), n(width), n(height), name, note];
	if (spots?.kind === 'spots') spots.spots.push(spot);
	else drawing.marks.push({ kind: 'spots', spots: [spot] });
	const fill = tone ?? toneOf(change, reach);
	const shape = `<rect x="${n(x + 2)}" y="${n(y + 2)}" width="${n(width - 4)}" height="${n(height - 4)}" rx="${n(7 * drawing.round)}" fill="${fill}"/>`;
	const pad = Math.min(14, width * 0.08);
	const room = width - 2 * pad - 2;
	// On a phone, words smaller than this can't be read
	const least = drawing.width < 900 ? 18 : 16;
	for (const size of [54, 46, 38, 32, 27, 23, 20, 18, 16]) {
		if (size < least) break;
		if (drawing.calm && size > 27) continue;
		const words = name.split(' ');
		const lines: string[] = [];
		for (const word of words) {
			const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
			if (lines.length && textWidth(joined, size, strongType()) <= room) lines[lines.length - 1] = joined;
			else lines.push(word);
		}
		const small = Math.max(Math.min(20, size), size * 0.66);
		const high = lines.length * size * 1.08 + small * 1.25 + 20;
		if (
			high > height ||
			lines.some((line) => textWidth(line, size, strongType()) > room) ||
			textWidth(note, small) > room
		)
			continue;
		return (
			shape +
			lines
				.map((line, i) =>
					text(x + pad, y + 10 + size * (0.92 + i * 1.08), line, {
						size,
						weight: strongType(),
						fill: ON_TILE,
						spacing: -size * 0.02
					})
				)
				.join('') +
			text(x + pad, y + 10 + lines.length * size * 1.08 + small * 0.95, note, {
				size: small,
				fill: ON_TILE,
				opacity: 0.88
			})
		);
	}
	// The name alone, cut where enough of it stays to know it by
	const [size, fits] = [20, shorten(name, room, 20, strongType())];
	return (fits === name || fits.length > 9) && height > 38
		? shape + text(x + pad, y + 12 + size * 0.9, fits, { size, weight: strongType(), fill: ON_TILE })
		: shape;
}

/** A treemap from edge to edge, colored by change. Largest first. */
export function treemap(
	tiles: CardTile[],
	{ reach = 1, sides = false, tones = undefined as string[] | undefined } = {}
) {
	return (box: Box): string => {
		const side = drawing.calm ? drawing.edge - 2 : 14;
		const inner = { x: side, y: box.y, width: drawing.width - 2 * side, height: box.height - 14 };
		const faded = fading(tiles);
		if (!sides) {
			const sorted = [...tiles].sort((a, b) => b.value - a.value);
			const places = layTiles(
				sorted.map(({ value }) => value),
				inner
			);
			return sorted
				.map((one, i) =>
					fade(tile(one, places[i], reach, tones?.[tiles.indexOf(one) % tones.length]), faded(one), 0.28)
				)
				.join('');
		}
		// Gains at the left and losses at the right
		const groups = [tiles.filter(({ change }) => (change ?? 0) > 0), tiles.filter(({ change }) => (change ?? 0) < 0)];
		const [gains, losses] = groups.map((group) => group.reduce((sum, { value }) => sum + value, 0));
		const share = !losses ? 1 : !gains ? 0 : Math.min(0.75, Math.max(0.25, gains / (gains + losses)));
		const split = inner.width * share;
		return groups
			.map((group, i) => {
				if (!group.length) return '';
				const sorted = [...group].sort((a, b) => b.value - a.value);
				const part = i ? { ...inner, x: inner.x + split, width: inner.width - split } : { ...inner, width: split };
				const places = layTiles(
					sorted.map(({ value }) => value),
					part
				);
				return sorted.map((one, j) => fade(tile(one, places[j], reach), faded(one), 0.28)).join('');
			})
			.join('');
	};
}

/** Room for a key with this many rows, and a little air below it */
const KEY_ROW = 34;

export interface KeyItem {
	id?: string;
	name: string;
	color: string;
	/** Drawn like the mark it explains */
	shape?: 'line' | 'dot' | 'bar' | 'tick' | 'ring';
	/** The opacity, when it is not full */
	faint?: number;
}
/** A sample of the mark, about 18 wide, around the middle of a row of words */
function sample({ color, shape, faint }: KeyItem, x: number, y: number): string {
	const paint = `fill="${color}"${faint ? ` fill-opacity="${faint}"` : ''}`;
	if (shape === 'dot') return `<circle cx="${n(x + 11)}" cy="${n(y)}" r="7.5" ${paint}/>`;
	if (shape === 'ring')
		return `<circle cx="${n(x + 11)}" cy="${n(y)}" r="6.5" fill="${NIGHT}" stroke="${color}" stroke-opacity="0.5" stroke-width="2.8"/>`;
	if (shape === 'bar') return `<rect x="${n(x + 4)}" y="${n(y - 8)}" width="14" height="16" rx="2" ${paint}/>`;
	if (shape === 'tick') return `<rect x="${n(x + 9)}" y="${n(y - 9)}" width="4" height="18" rx="2" ${paint}/>`;
	return `<rect x="${n(x)}" y="${n(y - 2.5)}" width="21" height="5" rx="2.5" ${paint}/>`;
}

/** Whole names in one row if they fit, and otherwise in two or three, where only the longest are cut */
function layKey(items: KeyItem[], question: string) {
	const edge = drawing.calm ? drawing.edge : Math.min(MARGIN, drawing.width * 0.05);
	const room = drawing.width - 2 * edge;
	const lay = (size: number, most: number, start: number) => {
		let [x, row] = [start, 0];
		const placed = items.map(({ name, color }) => {
			const words = shorten(name, most, size, strongType());
			const width = textWidth(words, size, strongType()) + 29;
			if (x > 0 && x + width > room) [x, row] = [0, row + 1];
			const at = { words, color, x: edge + x, row };
			x += width + 27;
			return at;
		});
		return { size, placed, rows: row + 1 };
	};
	const asked = question ? textWidth(question, type(22)) + 24 : 0;
	// A question that takes most of the row leaves no room for the answers
	const start = asked > room * 0.55 ? 0 : asked;
	for (const size of [type(24), type(22)]) {
		const whole = lay(size, Infinity, start);
		if (whole.rows === 1) return { edge, ...whole, asks: start > 0 };
	}
	// Names of a few letters say nothing, so many of them on a phone get a third row
	const rows = drawing.width < 800 && (items.length * 190) / room > 2 ? 3 : 2;
	let most = room;
	while (most > 60 && lay(type(22), most, 0).rows > rows) most -= 6;
	return { edge, ...lay(type(22), most, 0), asks: false };
}

export const keyHeight = (items: KeyItem[], question = '') => layKey(items, question).rows * KEY_ROW + 6;

/** Every color and its name above the chart. `keyHeight` says how much room it takes. */
export function placeKey(items: KeyItem[], box: Box, question = '', round = false): string {
	const { edge, size, placed, asks } = layKey(items, question);
	const faded = fading(items);
	return (
		(asks ? text(edge, box.y + 21, question, { size: type(22), fill: SOFT }) : '') +
		placed
			.map(({ words, color, x, row }, i) => {
				const y = box.y + row * KEY_ROW;
				return fade(
					`${drawing.calm ? sample({ shape: round ? 'dot' : 'line', ...items[i], color }, x, y + 14) : `<rect x="${n(x)}" y="${n(y + 3)}" width="20" height="20" rx="${n(5 * drawing.round)}" fill="${color}"/>`}${text(x + 29, y + 21, words, { size, weight: strongType() })}`,
					faded(items[i]),
					0.5
				);
			})
			.join('')
	);
}

/** Words on a band in light colors are white only on its two darkest colors, as on the page */
const inkOn = (color: string) => {
	if (color === OTHERS) return INK;
	if (color === COLORS[5] || color === COLORS[6]) return '#08090e';
	const [red, green, blue] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
	return 0.3 * red + 0.59 * green + 0.11 * blue < 105 ? '#fffffe' : '#08090f';
};

/** The edge of a band from week to week, without rounding off what happened between them */
const straight = ({ low, high }: Layer) => {
	const points = (heights: number[]) => heights.map((height, week) => `${week} ${(100 - height).toFixed(2)}`);
	return `M${[...points(high), ...points(low).reverse()].join('L')}Z`;
};

/** Plugins stacked week by week, each in its color, with the name on the band */
export function bandChart(
	all: Array<Band & { color: string; main?: boolean }>,
	dates: DateSpan,
	share: boolean,
	say = formatCount,
	/** How the page draws them: with names on curved bands, and with a scale and room at both ends */
	{ curved = true, framed = true } = {}
) {
	return (box: Box): string => {
		const bands = focused(all).map((band, i) => ({ ...band, color: tint(i, band.color, band.name) }));
		const inside = !drawing.calm || drawing.focus || curved;
		const fades = fading(bands);
		// Gray is already quiet enough
		const faded = (band: (typeof bands)[number]) => !drawing.focus && fades(band);
		// The largest at the bottom, as on the page
		const layers = stack(bands, share);
		const sums = bands[0]?.weeks.map((_, week) => bands.reduce((sum, { weeks }) => sum + (weeks[week] ?? 0), 0)) ?? [];
		// With one color, a key would only name the same gray again and again
		const inKey = drawing.focus ? bands.filter(({ main }) => main) : bands;
		const keyed = placeKey(inKey, box, '', curved);
		const key = keyHeight(inKey) + 8;
		const full = share ? 100 : Math.max(1, ...sums);
		const words = (value: number) => (share || say(1).endsWith('%') ? `${value}%` : formatCompact(value));
		const marks = (share ? (drawing.calm ? [25, 50, 75, 100] : [50, 100]) : valueTicks(full, 1)).map(
			(value): [number, string] => [value, words(value)]
		);
		const across = drawing.calm ? inset(box, framed ? marks.map(([, label]) => label) : []) : box;
		const whole = { ...across, y: box.y + key, height: box.height - DATES - key };
		const last = Math.max(1, (layers[0]?.low.length ?? 2) - 1);
		const frame = drawing.calm ? frameOf(whole, last + 1, dates, { edges: !framed }) : null;
		const plot = frame?.middle ?? whole;
		// Placed point by point, because a scaled drawing would have scaled borders
		const place = (path: string) =>
			path.replace(
				/(-?[\d.]+) (-?[\d.]+)/g,
				(_, x, y) => `${n(plot.x + (x / last) * plot.width)} ${n(plot.y + (y / 100) * plot.height)}`
			);
		const shapes = layers
			.map((layer, i) =>
				fade(
					`<path d="${place(drawing.calm && !curved ? straight(layer) : outline(layer))}" fill="${bands[i].color}"${drawing.focus && !bands[i].main ? ' fill-opacity="0.55"' : ''} stroke="${NIGHT}" stroke-width="${drawing.calm ? 2 : 2.5}"/>`,
					faded(bands[i]),
					0.28
				)
			)
			.join('');
		const step = (toDay(dates.to) - toDay(dates.from)) / Math.max(1, last);
		drawing.marks.push({
			kind: 'track',
			x: n(plot.x),
			y: n(plot.y),
			width: n(plot.width),
			height: n(plot.height),
			heads: sums.map((_, i) => {
				const date = formatDate(toDate(Math.round(toDay(dates.from) + i * step)), {
					month: 'short',
					day: 'numeric',
					year: 'numeric'
				});
				return step > 5 ? `Week to ${date}` : date;
			}),
			lines: layers.map(({ name, low, high }, i) => ({
				name,
				color: bands[i].color,
				at: low.map((under, week) => n(plot.y + (1 - (under + high[week]) / 200) * plot.height)),
				says: bands[i].weeks.map((value, week) =>
					value === null || !sums[week]
						? null
						: `${share ? `${((value / sums[week]) * 100).toFixed(1)}%, ` : ''}${say(value)}`
				)
			}))
		});
		const names = layers
			.map((layer, i) => {
				const room = drawing.calm ? px(1) : 1.35;
				const limits = { width: plot.width / room, height: plot.height / room };
				const whole = placeLabel(layer, limits);
				const [first] = layer.name.split(' ');
				// A band without room for its whole name takes the first word, such as AI
				const label =
					whole ?? (drawing.calm && first !== layer.name ? placeLabel({ ...layer, name: first }, limits) : null);
				// A name on a band that has faded would be louder than the one that stands out
				if (!inside || !label || faded(bands[i]) || (drawing.focus && bands[i].main)) return '';
				const isOther = layer.id === 'others';
				const size = drawing.calm
					? px(isOther ? Math.min(14, label.size) : label.size)
					: Math.max(22, label.size * 1.35);
				const words = whole ? layer.name : first;
				const half = textWidth(words, size, strongType()) / 2 + (drawing.calm ? 6 : 28);
				return text(
					Math.max(plot.x + half, Math.min(plot.x + plot.width - half, plot.x + (label.x / 100) * plot.width)),
					plot.y + (label.y / 100) * plot.height + size * 0.35,
					words,
					{
						size,
						weight: strongType(),
						fill: drawing.focus ? INK : drawing.calm ? inkOn(bands[i].color) : '#08090f',
						anchor: 'middle'
					}
				);
			})
			.join('');
		if (frame) return `${keyed}${framed ? scaleLines(marks, full, whole) : ''}${shapes}${names}${frame.over}`;
		return `${keyed}${shapes}${names}${dateAxis(dates, plot)}`;
	};
}

export interface CardDot {
	id?: string;
	/** What someone reads who points at it */
	says?: string;
	name: string;
	/** From 0 to 1, from the left and from the bottom */
	x: number;
	y: number;
	color: string;
	radius?: number;
	/** Named before the others, and ringed */
	main?: boolean;
	/** Never named */
	silent?: boolean;
}

/** Dots are smaller in a narrow picture */
export const dotScale = () => Math.max(0.7, Math.min(1, drawing.width / 1000));

/** Dots with as many names as fit. The first ones get theirs first. */
export function dots(
	all: CardDot[],
	{
		inset: room = [40, 20, 60, 40] as [left: number, top: number, right: number, bottom: number],
		most = 16,
		under = '' as string | ((plot: Box) => string),
		size = 25,
		glow = false
	} = {}
) {
	return (box: Box): string => {
		const [left, top, right, bottom] = room;
		const lead = drawing.focus && all.some(({ main }) => main);
		const faded = fading(all);
		const plot = {
			x: left,
			y: box.y + top,
			width: drawing.width - left - right,
			height: box.height - top - bottom
		};
		const at = all.map((dot) => ({
			...dot,
			color: lead && !dot.main && !isChosen(dot.name, dot.id) ? GRAY : dot.color,
			cx: plot.x + dot.x * plot.width,
			cy: plot.y + (1 - dot.y) * plot.height,
			r: (isChosen(dot.name, dot.id) ? Math.max(9, dot.radius ?? 7) : (dot.radius ?? 7)) * dotScale(),
			main: dot.main || (!!dot.name && isChosen(dot.name, dot.id)),
			silent: dot.silent && !isChosen(dot.name, dot.id),
			faded: faded(dot)
		}));
		const speaking = at.filter(({ name, silent }) => name && !silent);
		if (speaking.length)
			drawing.marks.push({
				kind: 'spots',
				spots: speaking.map(({ cx, cy, r, name, says }) => [n(cx - r), n(cy - r), n(2 * r), n(2 * r), name, says ?? ''])
			});
		const taken: Array<[number, number, number, number]> = at
			.filter(({ r, main }) => r >= 5 || main)
			.map(({ cx, cy, r }) => [cx - r, cy - r, cx + r, cy + r]);
		// Thousands of small stars are drawn as a few long paths, which are a tenth of the size
		const small = new Map<string, string[]>();
		const large = at.filter(({ name, main, silent, r, color, cx, cy }) => {
			if (main || !silent || name || r >= 5 || glow) return true;
			const key = `${color} ${(Math.round(r * 4) / 2).toFixed(1)}`;
			if (!small.has(key)) small.set(key, []);
			small.get(key)!.push(`M${n(cx)} ${n(cy)}h.01`);
			return false;
		});
		const dust = [...small]
			.map(([key, places]) => {
				const [color, width] = key.split(' ');
				return `<path d="${places.join('')}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
			})
			.join('');
		const marks = large
			.map(
				({ cx, cy, r, color, main, faded }) =>
					(glow && drawing.glow && r > 2.4
						? `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 2.6)}" fill="${color}" opacity="0.18"/>`
						: '') +
					`<circle cx="${n(cx)}" cy="${n(cy)}" r="${main ? r + (drawing.calm ? 2 : 5) : r}" fill="${color}"${faded ? ' opacity="0.25"' : ''}${r >= 5 ? ` stroke="${main && !drawing.calm ? INK : NIGHT}" stroke-width="${main && !drawing.calm ? 4 : 2}"` : ''}/>`
			)
			.join('');
		let count = 0;
		const names = [...at]
			.sort((a, b) => Number(!!b.main) - Number(!!a.main))
			.map(({ name, cx, cy, r, main, silent, faded }) => {
				if (
					silent ||
					(faded && !main) ||
					(!main && count >= (drawing.calm ? most / 2 : most) * Math.min(1, drawing.width / 1000))
				)
					return '';
				const big = type(main ? size + (drawing.calm ? 2 : 6) : size);
				const weight = main ? 'Bold' : strongType();
				const words = shorten(name, Math.min(330, drawing.width * 0.42), big, weight);
				const width = textWidth(words, big, weight);
				const reach = r + 9 + (main ? 5 : 0);
				const spots: Array<[number, number]> = [
					[cx + reach, cy + big * 0.35],
					[cx - reach - width, cy + big * 0.35],
					[cx - width / 2, cy - reach],
					[cx - width / 2, cy + reach + big * 0.75]
				];
				const free = spots.find(([x, y]) => {
					const area = [x - 5, y - big * 0.85, x + width + 5, y + big * 0.28];
					return (
						area[0] > 12 &&
						area[2] < drawing.width - 12 &&
						area[1] > box.y - 6 &&
						area[3] < box.y + box.height - 6 &&
						!taken.some(
							([a, b, c, d]) =>
								a < area[2] && c > area[0] && b < area[3] && d > area[1] && !(a === cx - r && b === cy - r)
						)
					);
				});
				// What was asked for is named even where other dots are in the way
				const spot = free ?? (main && isChosen(name) ? spots[2] : undefined);
				if (!spot) return '';
				count++;
				taken.push([spot[0] - 5, spot[1] - big * 0.85, spot[0] + width + 5, spot[1] + big * 0.28]);
				return text(spot[0], spot[1], words, {
					size: big,
					weight,
					halo: true
				});
			})
			.join('');
		return `${typeof under === 'string' ? under : under(plot)}${dust}${marks}${names}`;
	};
}

/** A row per plugin: its name, its weeks as a small mountain, and its number */
export function rows(all: Array<{ id?: string; name: string; values: Values; note: string; color?: string }>) {
	return (box: Box): string => {
		const height = Math.min(120, (box.height - 24) / all.length);
		const width = drawing.width;
		const edge = drawing.calm ? drawing.edge : Math.min(MARGIN, width * 0.05);
		const size = type(width < 800 ? 25 : 29);
		const faded = fading(all);
		// The notes take what they need, the names a third, and the small charts the rest
		const notes = Math.max(0, ...all.map(({ note }) => textWidth(note, size, strongType())));
		const start = edge + Math.min(364, width * 0.32);
		return all
			.map((row, i) => {
				const { name, values, note } = row;
				const color = tint(i, row.color ?? COLORS[0], name);
				const y = box.y + i * height;
				const plot = {
					x: start,
					y: y + 10,
					width: Math.max(40, Math.min(530, width - edge - notes - 24 - start)),
					height: height - 18
				};
				const max = Math.max(1, ...values.map((value) => value ?? 0));
				const shapes = stretches(values, plot, max)
					.map(
						(points) =>
							`<path d="M${join(points)}L${points[points.length - 1][0]} ${plot.y + plot.height}L${points[0][0]} ${plot.y + plot.height}Z" fill="${color}" fill-opacity="${drawing.calm ? 0.6 : 0.85}"/>`
					)
					.join('');
				const middle = y + height / 2 + 10;
				return fade(
					`<path d="M${n(edge)} ${n(y)}H${n(width - edge)}" stroke="#fff" stroke-opacity="0.1"/>${shapes}` +
						text(edge, middle, shorten(name, start - edge - 20, size, strongType()), {
							size,
							weight: strongType()
						}) +
						text(width - edge, middle, note, {
							size,
							weight: strongType(),
							fill: SOFT,
							anchor: 'end'
						}),
					faded(row),
					0.3
				);
			})
			.join('');
	};
}

/** A bar per plugin, with its name before it and its number after it */
export function namedBars(
	asked: Array<{ id?: string; name: string; value: number; note: string; color: string }>,
	{ size: usualSize = 26, tallest = 70 } = {}
) {
	return (box: Box): string => {
		const width = drawing.width - drawing.edge * Number(drawing.calm);
		const size = type(usualSize);
		// Each bar has its name beside it, so a color of its own would say nothing
		const all = drawing.calm ? focused(asked.map((bar) => ({ ...bar, color: GREEN }))) : asked;
		const faded = fading(all);
		const height = Math.min(drawing.calm ? tallest * 0.8 : tallest, (box.height - 20) / all.length);
		const start = width * 0.31;
		const notes = Math.max(0, ...all.map(({ note }) => textWidth(note, size, strongType())));
		const longest = Math.max(40, width - start - notes - 40);
		const most = Math.max(1e-9, ...all.map(({ value }) => value));
		drawing.marks.push({
			kind: 'spots',
			spots: all.map(({ name, note }, i) => [0, n(box.y + i * height), width, n(height), name, note])
		});
		return all
			.map((bar, i) => {
				const y = box.y + i * height;
				const long = Math.max(8, (bar.value / most) * longest);
				const middle = y + height / 2 + size * 0.32;
				return fade(
					`<rect x="${n(start)}" y="${n(y + 4)}" width="${n(long)}" height="${n(height - 9)}" rx="${n((drawing.calm ? 3 : 7) * drawing.round)}" fill="${tint(i, bar.color, bar.name)}"/>` +
						text(start - 16, middle, shorten(bar.name, start - 32, size, strongType()), {
							size,
							weight: strongType(),
							anchor: 'end'
						}) +
						text(start + long + 14, middle, bar.note, { size, weight: strongType(), fill: SOFT }),
					faded(bar),
					0.3
				);
			})
			.join('');
	};
}

export { bridge };
