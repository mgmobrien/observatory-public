/** The two pictures on our pages that are more than a chart: every plugin as a star, and the themes by color */
import { AUTOMATIC_REVIEW_DATE } from '$lib/departed-plugins';
import { formatCompact, formatCount } from '$lib/downloads/axis';
import { SKY_FLOOR, skyHeight, type SkyData, type SkyMore } from '$lib/downloads/sky';
import {
	across,
	arrivalLevels,
	clusters as clusterUp,
	FULL,
	isFull,
	joinYears,
	levelIn,
	valueSpans,
	viewOfCluster,
	worthNaming,
	type Arrangement,
	type Cluster,
	type Span,
	type View
} from '$lib/downloads/sky-arrange';
import { families, placeDots, type Family, type Theme } from '$lib/themes';
import { px, type } from './charts';
import { FAINT, INK, readable, text, textWidth, type Box } from './draw';
import { drawing, isChosen } from './drawing';

const n = (value: number) => +value.toFixed(1);

/** Pale on the night sky and dark on the light one, as in PluginSky.svelte */
const [OLD, YOUNG] = ['#c7d2ff', '#34d39a'];

/** What someone changed on the picture of all plugins */
export interface SkyState {
	laid: Arrangement;
	more: SkyMore;
	/** The days on which the plugins arrived */
	arrived: string[];
	/** The part that is shown, unless it is a cluster */
	view: View;
	cluster?: string;
	/** Heights are this week's downloads */
	weekly: boolean;
}

/**
 * PluginSky.svelte, as it opens or in a changed state. The page also names Relay and says below that this is because we make
 * it. An embed has no room to say so, and names plugins only by their downloads.
 */
export function pageSky({
	heights,
	count,
	reviewed,
	top,
	years,
	names,
	ids,
	state
}: Pick<SkyData, 'count' | 'reviewed' | 'top' | 'years'> & {
	heights: number[];
	names: string[];
	ids: string[];
	state?: SkyState;
}) {
	const laid = state?.laid ?? 'arrival';
	const floorAt = state?.weekly ? 1 : SKY_FLOOR;
	return (box: Box): string => {
		const phone = drawing.width < 800;
		const small = type(22);
		const [left, width] = [drawing.edge, drawing.width - 2 * drawing.edge];
		const foot = small * 2.2;
		// The clusters have their names above them, and no labels below
		const roof = px(14) + (laid === 'category' ? small * (phone ? 2 : 1) : 0);
		const plot = {
			x: left + px(phone ? 10 : 20),
			y: box.y + roof,
			width: width - px(phone ? 20 : 40),
			height: box.height - foot - px(14) - roof
		};
		let placeX = across(laid, count, state?.more ?? null);
		let placeY: ArrayLike<number> = heights;
		let groups: Cluster[] = [];
		let view = state?.view ?? FULL;
		if (state && laid === 'category') {
			({ x: placeX, y: placeY, clusters: groups } = clusterUp(state.more, heights, plot.width / plot.height));
			const own = groups.find(({ id }) => id === state.cluster);
			view = own ? viewOfCluster(own) : FULL;
		}
		const closer = !isFull(view);
		const toX = (share: number) => plot.x + ((share - view.x0) / (view.x1 - view.x0)) * plot.width;
		const toY = (share: number) => plot.y + (1 - (share - view.y0) / (view.y1 - view.y0)) * plot.height;
		const x = (at: number) => toX(placeX[at]);
		const y = (at: number) => toY(placeY[at]);
		// Dots grow a little in a closer view, where they have more room
		const wide = view.x1 - view.x0;
		const larger = closer ? Math.min(2.4, (1 / Math.max(wide, 0.001)) ** 0.3) : 1;
		const grown = Math.min(1.6, larger) * (laid === 'category' ? Math.min(1, 0.75 + 0.5 * (1 - wide)) : 1);
		const size = (at: number) =>
			px((phone ? 0.5 : 0.7) * larger + (phone ? 3 : 4.6) * grown * Math.max(0, heights[at]) ** 4);
		const floor = box.y + box.height - foot;
		const ranked = heights
			.map((_, at) => at)
			.filter(
				(at) =>
					!state ||
					(heights[at] >= 0 &&
						!Number.isNaN(placeX[at]) &&
						x(at) >= left &&
						x(at) <= left + width &&
						y(at) >= box.y &&
						y(at) <= floor)
			)
			.sort((a, b) => heights[b] - heights[a]);

		// Thousands of small stars are drawn as a few long paths, which are a tenth of the size
		const dust = new Map<string, string[]>();
		const large: string[] = [];
		const glows: string[] = [];
		for (const at of [...ranked].reverse()) {
			const [r, color] = [size(at), at >= reviewed ? YOUNG : drawing.focus ? FAINT : OLD];
			const light = 0.5 + 0.5 * heights[at];
			if (heights[at] > 0.72)
				glows.push(
					// No gradient, because its id would clash with the other sizes of the picture on the same page
					[5, 3.4, 2.1]
						.map(
							(wide) => `<circle cx="${n(x(at))}" cy="${n(y(at))}" r="${n(r * wide)}" fill="${color}" opacity="0.08"/>`
						)
						.join('')
				);
			if (r > 2.4)
				large.push(
					`<circle cx="${n(x(at))}" cy="${n(y(at))}" r="${n(r)}" fill="${color}" opacity="${light.toFixed(2)}"/>`
				);
			else {
				const key = `${color} ${(Math.round(r * 5) / 2.5).toFixed(1)} ${light.toFixed(1)}`;
				dust.set(key, [...(dust.get(key) ?? []), `M${n(x(at))} ${n(y(at))}h.01`]);
			}
		}
		const paths = [...dust].map(([key, places]) => {
			const [color, wide, light] = key.split(' ');
			return `<path d="${places.join('')}" stroke="${color}" stroke-opacity="${light}" stroke-width="${wide}" stroke-linecap="round" fill="none"/>`;
		});

		// The most downloaded of both colors take turns
		const [old, young] = [ranked.filter((at) => at < reviewed), ranked.filter((at) => at >= reviewed)];
		const chosen = ranked.filter((at) => isChosen(names[at] ?? '', ids[at]));
		const turns =
			laid === 'arrival'
				? old.slice(0, 60).flatMap((at, i) => [at, ...young.slice(i, i + 1)])
				: worthNaming(laid, ranked, { x: placeX, heights, reviewed });
		const bright = ranked.filter((at) => size(at) > px(2.4));
		const taken: Array<{ from: number; to: number; y: number }> = [];
		const words: string[] = [];
		// The name of a category stands above its cluster, on several lines on a phone
		// Where there is no room for all of them, the largest clusters keep theirs
		const tiny = small * 0.86;
		const clusterNames = groups
			.filter(({ id }) => id !== state?.cluster)
			.sort((a, b) => b.r - a.r)
			.flatMap((group) => {
				const middle = toX(group.x);
				const lines = phone ? group.name.split(/ (?!(?:and|&) )/) : [group.name];
				const half = Math.max(...lines.map((line) => textWidth(line, tiny))) / 2;
				const top = toY(group.y + group.ry) - px(4);
				if (middle < left + 30 || middle > left + width - 30 || top < box.y || top > floor - 10) return [];
				const at = Math.min(left + width - half - 2, Math.max(left + half + 2, middle));
				const all = lines.map((_, i) => ({
					from: at - half,
					to: at + half,
					y: top - (lines.length - 1 - i) * tiny * 1.05
				}));
				if (
					all.some((own) =>
						taken.some(
							(other) => Math.abs(other.y - own.y) < tiny && other.to > own.from - 4 && other.from < own.to + 4
						)
					)
				)
					return [];
				taken.push(...all);
				return lines.map((line, i) =>
					text(at, all[i].y, line, {
						size: tiny,
						fill: INK,
						weight: 'Medium',
						anchor: 'middle'
					})
				);
			});
		for (const at of new Set([...chosen, ...turns])) {
			// On a phone, the names of the categories leave no room for any plugin's
			if (words.length >= (phone ? (laid === 'category' && !closer ? 0 : 8) : 26)) break;
			const name = readable(names[at] ?? '');
			if (!name) continue;
			const long = textWidth(name, small);
			const reach = size(at) + px(5);
			const from = x(at) + reach + long > left + width - px(34) ? x(at) - reach - long : x(at) + reach;
			if (from < left + 4) continue;
			if (
				bright.some(
					(star) =>
						star !== at &&
						Math.abs(y(star) - y(at)) < size(star) + small * 0.3 &&
						x(star) + size(star) > from &&
						x(star) - size(star) < from + long
				)
			)
				continue;
			if (
				taken.some(
					(other) => Math.abs(other.y - y(at)) < px(17) && other.to > from - 14 && other.from < from + long + 14
				)
			)
				continue;
			taken.push({ from, to: from + long, y: y(at) });
			words.push(
				text(from, y(at) + small * 0.35, name, {
					size: small,
					fill: chosen.includes(at) ? INK : INK,
					weight: chosen.includes(at) ? 'Bold' : 'Medium'
				})
			);
		}
		const rank = new Map(
			heights
				.map((_, at) => at)
				.sort((a, b) => heights[b] - heights[a])
				.map((at, i) => [at, i + 1])
		);
		const spotOf = (at: number) =>
			`Number ${formatCount(rank.get(at)!)} by downloads${state?.weekly ? ' this week' : ''}`;
		drawing.marks.push({
			kind: 'spots',
			spots: ranked.slice(0, 150).map((at) => {
				const r = Math.max(5, size(at));
				return [n(x(at) - r), n(y(at) - r), n(2 * r), n(2 * r), readable(names[at] ?? ''), spotOf(at)];
			})
		});
		const scale = [1, 10, 100, 1000, 10_000, 100_000, 1_000_000, 10_000_000]
			.filter((line) => {
				const at = skyHeight(line, top, floorAt);
				const every = view.y1 - view.y0 > 0.7 ? [100, 10_000, 1_000_000].includes(line) : line > floorAt;
				return laid !== 'category' && every && line < top && at > view.y0 && at < view.y1;
			})
			.map((line) =>
				text(left + width - 8, toY(skyHeight(line, top, floorAt)) + small * 0.35, formatCompact(line), {
					size: small,
					fill: FAINT,
					anchor: 'end'
				})
			);
		const widthOf = (label: string) => textWidth(label, small) + px(12);
		const spans =
			laid === 'category'
				? []
				: laid !== 'arrival'
					? valueSpans(laid, state!.more, view)
					: levelIn(
							arrivalLevels({
								count,
								reviewed,
								reviewDate: AUTOMATIC_REVIEW_DATE,
								years,
								arrived: closer ? state!.arrived : null
							}),
							view,
							plot.width / px(46)
						);
		const labels = placeSpans(spans, { view, toX, left: plot.x, right: left + width, widthOf }).map(
			({ span, start }) => {
				return (
					`<path d="M${n(start)} ${n(floor)}v${n(foot)}" stroke="${span.green ? YOUNG : INK}" stroke-opacity="${span.green ? 1 : 0.3}" stroke-width="1.4"/>` +
					text(start + px(6), floor + foot * 0.66, span.label, { size: small, fill: span.green ? YOUNG : FAINT })
				);
			}
		);
		return (
			paths.join('') +
			glows.join('') +
			large.join('') +
			scale.join('') +
			clusterNames.join('') +
			words.join('') +
			(laid === 'category'
				? ''
				: `<path d="M${left} ${n(floor)}h${width}" stroke="${INK}" stroke-opacity="0.25" stroke-width="1.4"/>`) +
			labels.join('')
		);
	};
}

/** The labels that have room, the largest parts first, as in PluginSky.svelte */
function placeSpans(
	spans: Span[],
	{
		view,
		toX,
		left,
		right,
		widthOf
	}: {
		view: View;
		toX: (share: number) => number;
		left: number;
		right: number;
		widthOf: (label: string) => number;
	}
): Array<{ span: Span; start: number }> {
	let inView = spans.filter(({ x0, x1 }) => x1 > view.x0 + 1e-6 && x0 < view.x1 - 1e-6);
	if (inView.some(({ year }) => year)) inView = joinYears(inView, (x) => Math.max(left, toX(x)), widthOf);
	const size = view.x1 - view.x0;
	// The one that began before the picture does stands at its edge, until the next one pushes it out
	const weight = ({ x, x0, x1, green }: Span) => (green ? 2 : x < view.x0 - 0.01 * size ? -1 : x1 - x0);
	const chosen: Array<{ span: Span; start: number; end: number }> = [];
	for (const span of inView.sort((a, b) => weight(b) - weight(a) || a.x - b.x)) {
		const at = Math.max(left, toX(span.x));
		for (const label of [span.label, span.short]) {
			// The green part stays in the picture, however narrow it is
			const start = span.green ? Math.min(at, right - widthOf(label ?? '')) : at;
			const end = start + widthOf(label ?? '');
			if (!label || end > right || chosen.some((other) => start < other.end + 2 && end + 2 > other.start)) continue;
			chosen.push({ span: { ...span, label }, start, end });
			break;
		}
	}
	return chosen;
}

/** ColorChart.svelte: each theme in its main color, along the color circle */
export function pageThemes(themes: Theme[], family?: Family) {
	return (box: Box): string => {
		const phone = drawing.width < 800;
		const small = type(22);
		const [left, room] = [drawing.edge, drawing.width - 2 * drawing.edge];
		const [length, gray] = phone ? [340, 84] : [820, 170];
		const { dots, reach } = placeDots(themes, { length, largest: phone ? 25 : 50, smallest: phone ? 3 : 4, gray });
		const foot = small * 2;
		const scale = Math.min(room / length, (box.height - foot) / (2 * reach + 8));
		const start = left + (room - length * scale) / 2;
		const middle = box.y + (box.height - foot) / 2;
		const placed = dots.map((dot) => ({
			...dot,
			name: readable(dot.theme.name),
			x: start + dot.along * scale,
			y: middle + dot.across * scale,
			r: dot.radius * scale
		}));
		const chosen = placed.filter(({ name, theme }) => isChosen(name, theme.id));
		drawing.marks.push({
			kind: 'spots',
			spots: placed.map(({ x, y, r, name, theme }) => [
				n(x - r),
				n(y - r),
				n(2 * r),
				n(2 * r),
				name,
				theme.downloads === null ? 'No count' : `${formatCount(theme.downloads)} downloads`
			])
		});
		const circles = placed.map((dot) => {
			const faded = chosen.length ? !chosen.includes(dot) : family && dot.theme.family !== family.id;
			return `<circle cx="${n(dot.x)}" cy="${n(dot.y)}" r="${n(dot.r)}" fill="${dot.theme.color?.toUpperCase() ?? FAINT}" stroke="${INK}" stroke-opacity="0.2" stroke-width="0.8"${dot.theme.color ? '' : ' fill-opacity="0.4"'}${faded ? ' opacity="0.13"' : ''}/>`;
		});
		const total = (length - gray * 1.2) * scale;
		const floor = box.y + box.height - foot + 6;
		let at = start;
		const strip = families.map(({ from, sample, id }, i) => {
			const wide = (((families[i + 1]?.from ?? 360 + families[0].from) - from) / 360) * total;
			const drawn = `<rect x="${n(at)}" y="${n(floor)}" width="${n(wide + 0.5)}" height="${n(px(6))}" fill="${sample}"${family && id !== family.id ? ' opacity="0.25"' : ''}/>`;
			at += wide;
			return drawn;
		});
		return `${circles.join('')}${strip.join('')}${text(start + (length - gray / 2) * scale, floor + small * 0.7, 'mostly gray', { size: small, fill: FAINT, anchor: 'middle' })}`;
	};
}
