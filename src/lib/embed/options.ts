/**
 * What the address of an embedded chart can say, such as
 * /embed/plugins/dataview/chart/compare?view=rank&look=focus&theme=auto&highlight=dataview.
 *
 * People paste these addresses into their own pages, so a name or value that has worked must go on
 * working. A value that isn't known is passed over, and the chart is shown without it.
 */
import { SITE, chartPath, readChoice, type ShareChoice } from '$lib/share';

export const THEMES = ['auto', 'light', 'dark'] as const;
export const SHAPES = ['wide', 'square', 'tall'] as const;
export type EmbedTheme = (typeof THEMES)[number];
export type Shape = (typeof SHAPES)[number];

export interface EmbedOptions {
	look: string;
	theme: EmbedTheme;
	shape: Shape;
	/** Six digits each, without "#", in the order in which the chart draws its lines or bars */
	colors: string[];
	/** Ids or names of plugins that stand out */
	highlight: string[];
	/** Whether the title and the finding are shown */
	title: boolean;
	/** "none" lets the other page show through, and six digits are a color */
	background: string;
	/** The day a chart is frozen on, such as 2026-12-24. Empty for one that stays up to date. */
	on: string;
}

export const DEFAULTS: EmbedOptions = {
	look: 'site',
	theme: 'auto',
	shape: 'wide',
	colors: [],
	highlight: [],
	title: true,
	background: '',
	on: ''
};

/** Width and height of a picture, and of the layouts of an iframe from the widest to the narrowest */
export const SIZES: Record<Shape, { picture: [number, number]; ratio: string; layouts: Array<[number, number, from: number]> }> = {
	wide: {
		picture: [1200, 750],
		ratio: '8 / 5',
		layouts: [
			[1200, 750, 800],
			[900, 563, 530],
			[760, 585, 430],
			[600, 600, 0]
		]
	},
	square: {
		picture: [1000, 1000],
		ratio: '1',
		layouts: [
			[1000, 1000, 620],
			[640, 640, 0]
		]
	},
	tall: {
		picture: [960, 1200],
		ratio: '4 / 5',
		layouts: [
			[960, 1200, 600],
			[600, 750, 0]
		]
	}
};
/** A narrow wide chart gets a little more height than its shape asks for */
export const LEAST_HEIGHT = 360;

const list = (value: string | null, pattern: RegExp, most: number) =>
	(value ?? '')
		.split(',')
		.map((one) => one.trim().replace(/^#/, ''))
		.filter((one) => pattern.test(one))
		.slice(0, most);
const COLOR = /^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const oneOf = <T extends string>(all: readonly T[], value: string | null, fallback: T) =>
	all.find((one) => one === value) ?? fallback;

export function readOptions(params: URLSearchParams): EmbedOptions {
	const [on, look, background] = ['on', 'look', 'background'].map((name) => params.get(name) ?? '');
	return {
		look: /^[a-z]{1,20}$/.test(look) ? look : DEFAULTS.look,
		theme: oneOf(THEMES, params.get('theme'), DEFAULTS.theme),
		shape: oneOf(SHAPES, params.get('shape'), DEFAULTS.shape),
		colors: list(params.get('colors'), COLOR, 8),
		highlight: list(params.get('highlight'), /^[\p{L}\p{N}][\p{L}\p{N} ._+&'()-]{0,80}$/u, 8),
		title: params.get('title') !== 'off',
		background: background === 'none' || COLOR.test(background.replace(/^#/, '')) ? background.replace(/^#/, '') : '',
		on: /^\d{4}-\d{2}-\d{2}$/.test(on) ? on : ''
	};
}

/** Only what differs from the usual, so that the code stays short enough to read and change */
function query(choice: ShareChoice, options: EmbedOptions): string {
	const parts = chartPath('', 'x', choice).split('?')[1]?.split('&') ?? [];
	const add = (name: string, value: string) => parts.push(`${name}=${encodeURIComponent(value).replace(/%2C/g, ',')}`);
	add('look', options.look);
	if (options.theme !== DEFAULTS.theme) add('theme', options.theme);
	if (options.shape !== DEFAULTS.shape) add('shape', options.shape);
	if (options.colors.length) add('colors', options.colors.join(','));
	if (options.highlight.length) add('highlight', options.highlight.join(','));
	if (!options.title) add('title', 'off');
	if (options.background) add('background', options.background);
	if (options.on) add('on', options.on);
	return parts.join('&');
}

export const embedPath = (
	page: string,
	chart: string,
	choice: ShareChoice,
	options: EmbedOptions,
	kind: '' | '.png' = ''
): string => `/embed${chartPath(page, chart)}${kind}?${query(choice, options)}`;

const escape = (value: string) =>
	value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface Embedded {
	page: string;
	chart: string;
	choice: ShareChoice;
	options: EmbedOptions;
	/** What the chart shows, for people who can't see it */
	title: string;
}

/**
 * The link stands outside the frame, because search engines and readers without the frame see only
 * what is on the page itself. It carries our name and no search words: Google treats links stuffed
 * with those in a widget as spam.
 */
const credit = (page: string) => `Chart by <a href="${SITE}${page === '/' ? '' : page}">Observatory</a>`;

const size = (shape: Shape) =>
	`aspect-ratio:${SIZES[shape].ratio.replace(/ /g, '')}${shape === 'wide' ? `;min-height:${LEAST_HEIGHT}px` : ''}`;

export function websiteCode({ page, chart, choice, options, title }: Embedded): string {
	return `<iframe src="${escape(SITE + embedPath(page, chart, choice, options))}"
  title="${escape(title)}" loading="lazy"
  style="width:100%;${size(options.shape)};border:0;border-radius:12px"></iframe>
<p>${credit(page)}</p>`;
}

/** For places that show pictures but no frames, such as a README on GitHub */
export function pictureCode({ page, chart, choice, options, title }: Embedded, bothThemes: boolean): string {
	const address = (theme: EmbedTheme) => escape(SITE + embedPath(page, chart, choice, { ...options, theme }, '.png'));
	const link = `${SITE}${page === '/' ? '' : page}`;
	if (options.theme === 'auto' && bothThemes)
		return `<a href="${link}">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="${address('dark')}">
    <img src="${address('light')}" alt="${escape(title)}" width="100%">
  </picture>
</a>

${credit(page)}`;
	const plainly = title.replace(/[[\]\\]/g, '');
	return `[![${plainly}](${SITE + embedPath(page, chart, choice, options, '.png')})](${link})

Chart by [Observatory](${link})`;
}

/** Finds the address of one of our charts in code that someone changed, and reads it */
export function readCode(code: string): { page: string; chart: string; choice: ShareChoice; options: EmbedOptions } | null {
	const [, path, search] =
		/https:\/\/observatory\.md\/embed([^\s"'?)]*?)(?:\.png)?(?:\?([^\s"')]*))?(?=["'\s)]|$)/.exec(code) ?? [];
	if (path === undefined) return null;
	const [, page, chart] = /^(.*)\/chart\/([a-z-]+)$/.exec(path) ?? [];
	if (!chart) return null;
	const params = new URLSearchParams((search ?? '').replace(/&amp;/g, '&'));
	return { page: page || '/', chart, choice: readChoice(params), options: readOptions(params) };
}

/** Puts the chart as it is now into code that someone has changed, and leaves everything else they wrote */
export function changeCode(code: string, { page, chart, choice, options }: Omit<Embedded, 'title'>): string {
	const address = escape(SITE + embedPath(page, chart, choice, options));
	return code
		.replace(/https:\/\/observatory\.md\/embed\/[^\s"']*/, () => address)
		.replace(new RegExp(`aspect-ratio:\\s*[\\d./ ]+(;\\s*min-height:${LEAST_HEIGHT}px)?`), size(options.shape));
}

/** A name in the letters that an address takes. Case and signs don't matter when it is looked up. */
export const highlightName = (name: string): string =>
	name
		.replace(/[^\p{L}\p{N} ._+&'()-]+/gu, ' ')
		.replace(/^[^\p{L}\p{N}]+/u, '')
		.trim();
