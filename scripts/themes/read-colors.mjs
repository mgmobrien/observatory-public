/**
 * Reads the main colors of every Obsidian theme from its own style sheet, for the pictures on
 * /themes. Run it now and then, or after many themes have been added:
 *
 *   node scripts/themes/read-colors.mjs            only themes without colors yet
 *   node scripts/themes/read-colors.mjs --all      every theme again
 *
 * It opens a small page built like an Obsidian window in Chromium, applies the theme, and reads the
 * colors that come out. The page can't reach the network, so a style sheet can't load anything.
 * Settings that a theme offers through the Style Settings plugin are left as they are when new.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const RAW = 'src/lib/data/observatory-raw/obsidian-themes-metadata';
const OUT = 'src/lib/data/theme-colors.json';
const AT_ONCE = 4;

const newest = fs.readdirSync(RAW).filter((f) => f.endsWith('.json')).sort().at(-1);
const themes = JSON.parse(fs.readFileSync(path.join(RAW, newest), 'utf-8'));
const known = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf-8')) : {};
const all = process.argv.includes('--all');
const todo = themes.filter(({ name, repo }) => all || known[name]?.repo !== repo);

/**
 * What Obsidian itself uses where a theme sets nothing. HUE is that of its accent color, which people
 * can change in its settings: https://docs.obsidian.md/Reference/CSS+variables/Foundations/Colors
 */
const OBSIDIAN_HUE = 258;
const OTHER_HUE = 120;
const defaults = `
body { --accent-h: HUE; --accent-s: 88%; --accent-l: 66%;
	--color-accent: hsl(var(--accent-h), var(--accent-s), var(--accent-l));
	--color-accent-1: hsl(calc(var(--accent-h) - 3), calc(var(--accent-s) * 1.02), calc(var(--accent-l) * 1.15));
	--color-accent-2: hsl(calc(var(--accent-h) - 5), calc(var(--accent-s) * 1.05), calc(var(--accent-l) * 1.29));
	--background-primary: var(--color-base-00); --background-secondary: var(--color-base-20);
	--text-normal: var(--color-base-100); --text-muted: var(--color-base-70);
	--text-accent: var(--color-accent); --interactive-accent: var(--color-accent);
	--link-color: var(--text-accent); --tag-color: var(--text-accent); --bold-color: inherit;
	--h1-color: inherit; --h2-color: inherit; }
.theme-dark { --color-base-00: #1e1e1e; --color-base-05: #212121; --color-base-10: #242424;
	--color-base-20: #262626; --color-base-25: #2a2a2a; --color-base-30: #363636;
	--color-base-35: #3f3f3f; --color-base-40: #555; --color-base-50: #666; --color-base-60: #999;
	--color-base-70: #bababa; --color-base-100: #dadada; }
.theme-light { --color-base-00: #fff; --color-base-05: #fcfcfc; --color-base-10: #fafafa;
	--color-base-20: #f6f6f6; --color-base-25: #e3e3e3; --color-base-30: #e0e0e0;
	--color-base-35: #d4d4d4; --color-base-40: #bdbdbd; --color-base-50: #ababab;
	--color-base-60: #707070; --color-base-70: #5a5a5a; --color-base-100: #222; }
body { background-color: var(--background-primary); color: var(--text-normal); }
.workspace-split.mod-left-split { background-color: var(--background-secondary); color: var(--text-muted); }
.workspace-split.mod-root .view-content { background-color: var(--background-primary); }
h1 { color: var(--h1-color); } h2 { color: var(--h2-color); }
a.internal-link { color: var(--link-color); } a.tag { color: var(--tag-color); }
strong { color: var(--bold-color); }
#accent { color: var(--interactive-accent) !important; }`;

const shell = `<div class="app-container"><div class="horizontal-main-container"><div class="workspace">
<div class="workspace-split mod-horizontal mod-left-split"><div class="workspace-tabs"><div class="workspace-tab-container">
<div class="workspace-leaf"><div class="workspace-leaf-content" data-type="file-explorer"><div class="nav-files-container">
<div class="nav-file"><div class="nav-file-title"><div class="nav-file-title-content" id="side">Note</div></div></div></div></div></div></div></div></div>
<div class="workspace-split mod-vertical mod-root"><div class="workspace-tabs mod-active"><div class="workspace-tab-container">
<div class="workspace-leaf mod-active"><div class="workspace-leaf-content" data-type="markdown" data-mode="preview">
<div class="view-content"><div class="markdown-reading-view"><div class="markdown-preview-view markdown-rendered">
<div class="markdown-preview-sizer markdown-preview-section"><h1 id="h1">Title</h1><h2 id="h2">Title</h2>
<p id="p">Text <strong id="strong">bold</strong> <a class="internal-link" id="link">link</a> <a class="tag" id="tag">#tag</a></p>
<i id="accent">Button</i>
</div></div></div></div></div></div></div></div></div></div></div></div>`;

/** Runs in the page */
function readColors(mode) {
	document.body.className = `theme-${mode} mod-windows is-frameless show-inline-title`;
	const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
		willReadFrequently: true
	});
	const rgba = (color) => {
		pen.clearRect(0, 0, 1, 1);
		pen.fillStyle = '#000';
		pen.fillStyle = color;
		pen.fillRect(0, 0, 1, 1);
		const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
		return [r, g, b, a / 255];
	};
	const over = ([r, g, b, a], [R, G, B]) => [r, g, b].map((c, i) => c * a + [R, G, B][i] * (1 - a));
	const base = mode === 'dark' ? [30, 30, 30] : [255, 255, 255];
	const behind = (element) => {
		const layers = [];
		for (let e = element; e; e = e.parentElement) layers.push(rgba(getComputedStyle(e).backgroundColor));
		return layers.reverse().reduce((below, layer) => over(layer, below), base);
	};
	const hex = (color) => '#' + color.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
	const at = (id) => document.getElementById(id);
	const page = behind(at('p'));
	const side = behind(at('side'));
	const ink = (id, below) => hex(over(rgba(getComputedStyle(at(id)).color), below));
	return {
		page: hex(page),
		side: hex(side),
		text: ink('p', page),
		sideText: ink('side', side),
		heading: ink('h1', page),
		heading2: ink('h2', page),
		link: ink('link', page),
		tag: ink('tag', page),
		accent: ink('accent', page),
		bold: ink('strong', page)
	};
}

const light = (hex) => {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
	const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
};

async function styleSheet(repo) {
	for (const file of ['theme.css', 'obsidian.css']) {
		const response = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/${file}`);
		if (response.ok) return await response.text();
	}
	return null;
}

const browser = await chromium.launch(
	process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}
);
let failed = 0;
async function worker() {
	const context = await browser.newContext({ offline: true, javaScriptEnabled: true });
	await context.route('**/*', (route) => route.abort());
	const page = await context.newPage();
	for (let theme = todo.pop(); theme; theme = todo.pop()) {
		const { name, repo, modes } = theme;
		try {
			const css = await styleSheet(repo);
			if (!css) throw new Error('no style sheet');
			await page.setContent(`<!doctype html><html><head></head><body>${shell}</body></html>`);
			await page.evaluate(
				([base, own]) => {
					for (const text of [base, own])
						document.head.append(Object.assign(document.createElement('style'), { textContent: text }));
				},
				// Pictures and fonts inside the file are large and have no say in the colors
				[defaults.replace('HUE', OBSIDIAN_HUE), css.replace(/url\(\s*(['"]?)data:[^)]*?\1\s*\)/g, 'none')]
			);
			const entry = { repo };
			for (const mode of modes) {
				const colors = await page.evaluate(readColors, mode);
				// Text nobody could read means that we read the style sheet wrongly
				if (contrast(colors.text, colors.page) >= 3) entry[mode] = colors;
			}
			// Whatever changes along with Obsidian's accent color is not the theme's own choice
			await page.evaluate(
				(text) => (document.querySelector('style').textContent = text),
				defaults.replace('HUE', OTHER_HUE)
			);
			for (const mode of modes) {
				if (!entry[mode]) continue;
				const other = await page.evaluate(readColors, mode);
				const follows = Object.keys(other).filter((part) => other[part] !== entry[mode][part]);
				if (follows.length) entry[mode].follows = follows;
			}
			known[name] = entry;
		} catch (error) {
			failed++;
			console.log(`${name} (${repo}): ${error.message.split('\n')[0]}`);
		}
	}
	await context.close();
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));
await browser.close();

const listed = new Set(themes.map(({ name }) => name));
const kept = Object.entries(known)
	.filter(([name]) => listed.has(name))
	.sort(([a], [b]) => (a < b ? -1 : 1));
fs.writeFileSync(
	OUT,
	`{\n${kept.map(([name, entry]) => `${JSON.stringify(name)}: ${JSON.stringify(entry)}`).join(',\n')}\n}\n`
);
console.log(`${kept.length} themes with colors, ${failed} not read`);
