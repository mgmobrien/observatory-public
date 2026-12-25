/** Draws a chart for someone else's page: any of the looks, at any size, with what they chose */
import type { EmbedOptions } from '$lib/embed/options';
import { longDate, shortDate } from '$lib/downloads/axis';
import { escapeXml, type Card } from './draw';
import { drawWith, type Mark, type Tint } from './drawing';
import { lookOf } from './looks';
import { calmMargin } from './looks/calm';
import type { Palette, Theme } from './looks/look';

export interface Drawn {
	svg: string;
	marks: Mark[];
	/** What can have another color, and the one it has */
	tints: Tint[];
	/** What was asked to stand out and is not in this chart */
	missing: string[];
}

/** Puts a look's colors in place of the usual ones. Words in the picture are never touched. */
function paint(svg: string, { all = {}, words = {} }: Palette): string {
	return svg.replace(/<(\w+)([^>]*)>/g, (tag, name: string, attributes: string) =>
		attributes.includes('#')
			? `<${name}${attributes.replace(
					/ (fill|stroke|stop-color)="(#[0-9a-f]{3,6})"/g,
					(whole, attribute: string, color: string) => {
						const next = (name === 'text' && attribute === 'fill' && words[color]) || all[color];
						return next ? ` ${attribute}="${next}"` : whole;
					}
				)}>`
			: tag
	);
}

/** What is counted, without the day that cards write beside it */
function unitOf(corner: string | undefined, date: string): string {
	const words = (corner ?? '').replace(shortDate(date), '').replace(/[,\s]+$/, '');
	return /^(press play|guide|through)/i.test(words) ? '' : words;
}

export function drawEmbed(
	card: Card,
	[width, height]: [number, number],
	theme: Theme,
	options: EmbedOptions,
	date: string,
	link?: string
): Drawn {
	const look = lookOf(options.look);
	const palette = look.themes[theme]!;
	const page = options.background && options.background !== 'none' ? `#${options.background}` : '';
	const marks: Mark[] = [];
	const tints: Tint[] = [];
	const found = new Set<string>();
	const colors = options.colors.map((color) => `#${color.toLowerCase()}`);
	const body = drawWith({ ...look.style, edge: calmMargin(width), width, height, colors, highlight: options.highlight, marks, tints, found }, () =>
		look.frame({
			card: { ...card, title: card.still ?? card.title },
			width,
			height,
			theme,
			titled: options.title,
			unit: (look.style.calm && card.unit) || unitOf(card.corner, date),
			frozen: !!options.on,
			dated: options.on ? `As it was on ${longDate(date)}` : `Updated daily, through ${longDate(date)}`,
			datedShort: options.on ? `On ${longDate(date)}` : `Through ${longDate(date)}`,
			chart: card.chart ?? (() => ''),
			link: (drawn) =>
				link ? `<a href="${escapeXml(link)}" target="_blank" rel="noopener">${drawn}</a>` : drawn,
			bare: !!options.background
		})
	);
	const back = page ? `<rect width="${width}" height="${height}" fill="${page}"/>` : '';
	const own = { ...palette, all: { ...palette.all, ...(page && { '#090b14': page }) } };
	return {
		svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${back}${paint(body, own)}</svg>`,
		marks: marks.map((mark) =>
			mark.kind === 'track'
				? { ...mark, lines: mark.lines.map((line) => ({ ...line, color: palette.all?.[line.color] ?? line.color })) }
				: mark
		),
		tints: tints.map(({ name, color }) => ({ name, color: palette.all?.[color] ?? color })),
		missing: options.highlight.filter((asked) => !found.has(asked))
	};
}
