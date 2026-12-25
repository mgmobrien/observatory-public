/** The two pictures on our pages that are more than a chart: every plugin as a star, and the themes by color */
import { AUTOMATIC_REVIEW_DATE } from '$lib/departed-plugins';
import { formatCompact, formatCount } from '$lib/downloads/axis';
import { skyHeight, type SkyData } from '$lib/downloads/sky';
import { FULL, arrivalSpans, joinYears } from '$lib/downloads/sky-arrange';
import { families, placeDots, type Family, type Theme } from '$lib/themes';
import { px, type } from './charts';
import { FAINT, INK, readable, text, textWidth, type Box } from './draw';
import { drawing, isChosen } from './drawing';

const n = (value: number) => +value.toFixed(1);

/** Colors that stay as they are in light mode, where the page keeps the night around the stars */
const SKY = {
	behind: '#09090c',
	old: '#c7d2ff',
	young: '#34d39a',
	words: '#e4e4e8',
	quiet: '#d4d4d9',
	line: '#3f3f47'
};

/** PluginSky.svelte, as it opens */
export function pageSky({
	heights,
	count,
	reviewed,
	top,
	years,
	names,
	ids
}: Pick<SkyData, 'count' | 'reviewed' | 'top' | 'years'> & { heights: number[]; names: string[]; ids: string[] }) {
	return (box: Box): string => {
		const phone = drawing.width < 800;
		const small = type(22);
		const [left, width] = [drawing.edge, drawing.width - 2 * drawing.edge];
		const foot = small * 2.2;
		const plot = {
			x: left + px(phone ? 10 : 20),
			y: box.y + px(14),
			width: width - px(phone ? 20 : 40),
			height: box.height - foot - px(28)
		};
		const x = (at: number) => plot.x + (at / Math.max(1, count - 1)) * plot.width;
		const y = (at: number) => plot.y + (1 - heights[at]) * plot.height;
		const size = (at: number) => px((phone ? 0.5 : 0.7) + (phone ? 3 : 4.6) * heights[at] ** 4);
		const ranked = heights.map((_, at) => at).sort((a, b) => heights[b] - heights[a]);

		// Thousands of small stars are drawn as a few long paths, which are a tenth of the size
		const dust = new Map<string, string[]>();
		const large: string[] = [];
		const glows: string[] = [];
		for (const at of [...ranked].reverse()) {
			const [r, color] = [size(at), at >= reviewed ? SKY.young : drawing.focus ? SKY.quiet : SKY.old];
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
		const turns = old.slice(0, 60).flatMap((at, i) => [at, ...young.slice(i, i + 1)]);
		const bright = ranked.filter((at) => size(at) > px(1.4));
		const taken: Array<{ from: number; to: number; y: number }> = [];
		const words: string[] = [];
		for (const at of new Set([...chosen, ...turns])) {
			if (words.length >= (phone ? 8 : 26)) break;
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
					fill: chosen.includes(at) ? '#fffffe' : SKY.words,
					weight: chosen.includes(at) ? 'Bold' : 'Medium'
				})
			);
		}
		drawing.marks.push({
			kind: 'spots',
			spots: ranked.slice(0, 150).map((at) => {
				const r = Math.max(5, size(at));
				return [
					n(x(at) - r),
					n(y(at) - r),
					n(2 * r),
					n(2 * r),
					readable(names[at] ?? ''),
					`Number ${formatCount(ranked.indexOf(at) + 1)} by downloads`
				];
			})
		});
		const scale = [100, 10_000, 1_000_000]
			.filter((line) => line < top)
			.map((line) =>
				text(left + width - 8, plot.y + (1 - skyHeight(line, top)) * plot.height + small * 0.35, formatCompact(line), {
					size: small,
					fill: SKY.quiet,
					anchor: 'end'
				})
			);
		const floor = box.y + box.height - foot;
		const widthOf = (label: string) => textWidth(label, small) + px(12);
		const at = (share: number) => plot.x + share * plot.width;
		const spans = joinYears(
			arrivalSpans({ count, reviewed, reviewDate: AUTOMATIC_REVIEW_DATE, years, arrived: null }, FULL),
			at,
			widthOf
		);
		let edge = Infinity;
		const labels = [...spans].reverse().map((span) => {
			const start = Math.min(at(span.x), left + width - widthOf(span.label));
			if (start + widthOf(span.label) > edge) return '';
			edge = start;
			return (
				`<path d="M${n(start)} ${n(floor)}v${n(foot)}" stroke="${span.green ? SKY.young : SKY.line}" stroke-width="1.4"/>` +
				text(start + px(6), floor + foot * 0.66, span.label, { size: small, fill: span.green ? SKY.young : SKY.quiet })
			);
		});
		return (
			`<rect x="${left}" y="${n(box.y)}" width="${width}" height="${n(box.height)}" rx="${n(px(12))}" fill="${SKY.behind}"/>` +
			paths.join('') +
			glows.join('') +
			large.join('') +
			scale.join('') +
			words.join('') +
			`<path d="M${left} ${n(floor)}h${width}" stroke="${SKY.line}" stroke-width="1.4"/>` +
			labels.join('')
		);
	};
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
