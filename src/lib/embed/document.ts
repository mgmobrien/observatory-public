/**
 * The page inside an iframe on someone else's site. It is complete in itself: no analytics, no
 * cookies, no storage, and nothing from any other host, because its readers never chose to visit us.
 */
import { drawEmbed } from '$lib/cards/embed';
import { escapeXml, type Card } from '$lib/cards/draw';
import { lookOf, themeOf } from '$lib/cards/looks';
import type { Theme } from '$lib/cards/looks/look';
import type { Tint } from '$lib/cards/drawing';
import { SIZES, type EmbedOptions } from './options';
import pointer from './pointer.js?raw';

export interface EmbedData {
	title: string;
	/** The title and what the numbers say today, for a chart that won't change */
	finding: string;
	/** The day the numbers run through */
	date: string;
	/** What can stand out in this chart */
	names: string[];
	/** What can have another color, in the order of `colors` in the address, for each theme that is drawn */
	tints: Partial<Record<Theme, Tint[]>>;
	missing: string[];
	/** The themes that this look has */
	themes: Theme[];
}

const inScript = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

export function embedDocument(asked: Card, options: EmbedOptions, date: string, link: string, fonts = '/fonts'): string {
	const card = { ...asked, title: asked.still ?? asked.title };
	const look = lookOf(options.look);
	const both = options.theme === 'auto' && look.themes.light && look.themes.dark;
	const themes: Theme[] = both ? ['light', 'dark'] : [themeOf(look, options.theme === 'light' ? 'light' : 'dark')];
	const { layouts } = SIZES[options.shape];
	const drawn = themes.flatMap((theme) =>
		layouts.map(([width, height, from], i) => ({
			theme,
			from,
			below: i ? layouts[i - 1][2] : 0,
			...drawEmbed(card, [width, height], theme, options, date, link)
		}))
	);
	const pageOf = (theme: Theme) =>
		options.background === 'none' ? 'transparent' : options.background ? `#${options.background}` : look.themes[theme]!.page;

	const rules = drawn
		.map(({ from, below }, i) => {
			const size = `${from ? `(min-width:${from}px)` : 'all'}${below ? ` and (max-width:${below - 0.02}px)` : ''}`;
			const theme = both ? ` and (prefers-color-scheme:${drawn[i].theme})` : '';
			return `@media ${size.replace('all and ', '')}${theme}{#l${i}{display:block}}`;
		})
		.join('');
	const colors = (theme: Theme) =>
		theme === 'dark'
			? '--tip:#1b1e29;--ink:#fafafa;--soft:#b6bccb;--line:#fff'
			: '--tip:#fff;--ink:#18181b;--soft:#52525b;--line:#09090b';
	const face = (family: string, weight: string, file: string) =>
		`@font-face{font-family:"${family}";font-weight:${weight};src:url(${fonts}/${file}) format("woff2");font-display:swap}`;
	const fontRules =
		face('Geist', '100 900', 'Geist/geist.woff2') +
		face('Geist Medium', '100 900', 'Geist/geist.woff2');

	const names = new Set(
		drawn[0].marks.flatMap((mark) =>
			mark.kind === 'track' ? mark.lines.map(({ name }) => name) : mark.spots.map(([, , , , name]) => name)
		)
	);
	const about: EmbedData = {
		title: card.title,
		finding: `${card.title}. ${card.line}`,
		date,
		names: [...names].filter((name) => name).slice(0, 60),
		tints: Object.fromEntries(themes.map((theme) => [theme, drawn.find((one) => one.theme === theme)!.tints])),
		missing: drawn[0].missing,
		themes: Object.keys(look.themes) as Theme[]
	};
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeXml(card.title)} | Observatory</title>
<style>${fontRules}
:root{color-scheme:${both ? 'light dark' : themes[0]};${colors(themes[0])};--page:${pageOf(themes[0])}}
${both ? `@media(prefers-color-scheme:dark){:root{${colors('dark')};--page:${pageOf('dark')}}}` : ''}
html,body{margin:0;height:100%;background:var(--page);overflow:hidden;font-family:Geist,system-ui,sans-serif}
.layout{display:none;height:100%;outline-offset:-3px}
svg{display:block;width:100%;height:100%;touch-action:pan-y;font-family:system-ui,sans-serif}
a:hover{text-decoration:underline;text-decoration-thickness:1px}
.guide{stroke:var(--line);stroke-opacity:.35;stroke-width:2}
.spot{stroke:var(--tip);stroke-width:4}
.ring{fill:none;stroke:var(--line);stroke-width:3}
#tip{position:fixed;pointer-events:none;box-sizing:border-box;max-width:min(260px,calc(100vw - 12px));padding:8px 10px;border-radius:9px;background:var(--tip);color:var(--ink);font-size:12px;line-height:1.45;box-shadow:0 4px 18px rgb(0 0 0/.28)}
#tip p{margin:0;font-weight:600}
#tip div{display:flex;align-items:center;gap:6px;color:var(--soft)}
#tip b{margin-left:auto;padding-left:10px;font-weight:500;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
#tip p+div:last-child b:first-child{margin-left:0;padding-left:0}
#tip span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#tip i{flex:none;width:8px;height:8px;border-radius:3px}
#tip .on{color:var(--ink);font-weight:700}
#tip .on b{font-weight:700}
${rules}</style>
</head>
<body>
${drawn
	.map(({ svg }, i) => `<div class="layout" id="l${i}" tabindex="0" role="group" aria-label="${escapeXml(about.finding)}">${svg.replace(/id="(g\d+)"/g, `id="$1-${i}"`).replace(/url\(#(g\d+)\)/g, `url(#$1-${i})`)}</div>`)
	.join('\n')}
<div id="tip" role="status" hidden></div>
<script type="application/json" id="about">${inScript(about)}</script>
<script type="application/json" id="marks">${inScript(drawn.map(({ marks }) => marks))}</script>
<script>${pointer}</script>
</body>
</html>`;
}
