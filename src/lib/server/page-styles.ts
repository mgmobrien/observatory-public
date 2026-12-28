/**
 * Every page carries its styles inside it, so that it can be drawn as soon as it arrives. All styles of
 * the site together are far larger than what one page uses, though, and often larger than the page.
 * So each page only gets the rules for the classes in its HTML. The complete style sheet follows
 * without holding anything up. It is kept by the browser for every other page, and covers what
 * scripts add later.
 */

type Rule =
	/** `needs` holds the classes of each selector. One of them must be on the page in full. */
	| { css: string; needs: string[][] }
	/** `@media` and other blocks with rules inside */
	| { open: string; rules: Rule[] };

/** Set by scripts before the complete style sheet arrives */
const ALWAYS = ['dark'];

const CLASS = /\.((?:\\.|[\w-]|[^\x00-\x7f])+)/g;
/** What :not(), :is() and the like hold can be absent from the page while the rule still applies */
const inParentheses = /\((?:[^()\\]|\\.|\([^()]*\))*\)/g;

export function classesOf(selector: string): string[] {
	return [...selector.replace(inParentheses, '').matchAll(CLASS)].map(([, name]) =>
		name.replace(/\\([0-9a-f]{1,6}) ?|\\(.)/gi, (_, code, char) =>
			code ? String.fromCodePoint(parseInt(code, 16)) : char
		)
	);
}

/** Splits at commas that are not inside parentheses or escaped */
function selectorsOf(prelude: string): string[] {
	const selectors: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < prelude.length; i++) {
		const char = prelude[i];
		if (char === '\\') i++;
		else if (char === '(' || char === '[') depth++;
		else if (char === ')' || char === ']') depth--;
		else if (char === ',' && !depth) {
			selectors.push(prelude.slice(start, i));
			start = i + 1;
		}
	}
	return [...selectors, prelude.slice(start)];
}

export function readRules(css: string): Rule[] {
	const rules: Rule[] = [];
	let start = 0;
	let brace = -1;
	let depth = 0;
	let quote = '';
	for (let i = 0; i < css.length; i++) {
		const char = css[i];
		if (char === '\\') i++;
		else if (quote) {
			if (char === quote) quote = '';
		} else if (char === '"' || char === "'") quote = char;
		else if (char === '{') {
			if (!depth++) brace = i;
		} else if (char === '}' && !--depth) {
			const prelude = css.slice(start, brace).trim();
			const whole = css.slice(start, i + 1).trim();
			if (/^@(media|supports|container|layer)\b/.test(prelude))
				rules.push({ open: prelude, rules: readRules(css.slice(brace + 1, i)) });
			// Fonts and animations are always kept
			else rules.push({ css: whole, needs: prelude.startsWith('@') ? [[]] : selectorsOf(prelude).map(classesOf) });
			start = i + 1;
		} else if (char === ';' && !depth) {
			// A statement without a block, such as @import
			rules.push({ css: css.slice(start, i + 1).trim(), needs: [[]] });
			start = i + 1;
		}
	}
	return rules;
}

export function writeRules(rules: Rule[], used: Set<string>): string {
	let css = '';
	for (const rule of rules) {
		if ('css' in rule) {
			if (rule.needs.some((classes) => classes.every((name) => used.has(name)))) css += rule.css;
			continue;
		}
		const inside = writeRules(rule.rules, used);
		if (inside) css += `${rule.open}{${inside}}`;
	}
	return css;
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&#39;': "'" };

function classesIn(html: string): Set<string> {
	const used = new Set(ALWAYS);
	const lists = new Set<string>();
	for (const [, list] of html.matchAll(/\sclass="([^"]*)"/g)) lists.add(list);
	for (const list of lists) {
		const names = list.includes('&') ? list.replace(/&(?:amp|quot|lt|gt|#39);/g, (entity) => ENTITIES[entity]) : list;
		for (const name of names.split(/\s+/)) if (name) used.add(name);
	}
	return used;
}

/** Pages of one kind share their styles, so there are only a few to read */
const read = new Map<string, Rule[]>();

/** SvelteKit names the style sheets that it put into the page, switched off */
const SWITCHED_OFF = /[ \t]*<link href="([^"]+)" rel="stylesheet" disabled media="\(max-width: 0\)">\n?/g;

/** Switched on together once all have arrived, because the browser goes over the whole page each time */
const ALL_AT_ONCE =
	`function allStyles(){var sheets=[].slice.call(document.querySelectorAll('link[media="print"]'));` +
	`if(sheets.every(function(one){return one.sheet}))sheets.forEach(function(one){one.media='all'})}`;

export function slimStyles(html: string): string {
	const from = html.indexOf('<style>');
	const to = html.indexOf('</style>', from);
	const sheets = [...html.matchAll(SWITCHED_OFF)].map(([, href]) => href);
	// Without the complete sheets, what scripts add later would have no styles
	if (from < 0 || to < 0 || !sheets.length) return html;

	const css = html.slice(from + 7, to);
	let rules = read.get(css);
	if (!rules) read.set(css, (rules = readRules(css)));

	const rest = html.slice(to + 8).replace(SWITCHED_OFF, '');
	// They stand after the page's own rules, so that in the end only their order counts
	const links = sheets
		.map((href) => `<link href="${href}" rel="stylesheet" media="print" fetchpriority="high" onload="allStyles()">`)
		.join('');
	return `${html.slice(0, from).replace(SWITCHED_OFF, '')}<style>${writeRules(rules, classesIn(html))}</style><script>${ALL_AT_ONCE}</script>${links}${rest}`;
}
