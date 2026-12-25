/**
 * Photographs every Obsidian theme in Obsidian itself, in each of its modes and with the same
 * made-up note, for the pages below /themes:
 *
 *   npx tsx scripts/themes/photograph.mjs /path/to/unpacked/obsidian                themes without a photograph
 *   npx tsx scripts/themes/photograph.mjs /path/to/unpacked/obsidian --all          every theme again
 *   npx tsx scripts/themes/photograph.mjs /path/to/unpacked/obsidian minimal its-theme    these themes
 *
 * Needs the Linux version of Obsidian (obsidian-X.Y.Z.tar.gz of a release at
 * https://github.com/obsidianmd/obsidian-releases/releases), Python with Pillow 11.3 or later, and
 * xvfb-run on a computer without a screen. All themes take about ten minutes.
 *
 * Every theme is a style sheet, so nothing of its maker's runs as a program. The notes and settings
 * live in a temporary folder, and nobody is signed in.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { PICTURE, themeIds } from '../../src/lib/themes.ts';

const LIST = 'src/lib/data/observatory-raw/obsidian-themes-metadata';
const OUT = 'src/lib/data/theme-photographs.json';
const PICTURES = 'static/theme-pictures';
/**
 * Pictures that came out without the note, or with the sidebar over it. That may be our computer,
 * which has no graphics card, so they are left out instead of making the theme look broken.
 */
const LEFT_OUT = { 'aurora-glass': ['dark'], 'liquid-glass': ['dark', 'light'] };
const AT_ONCE = 6;
const FIRST_PORT = 9360;

const [obsidian, ...asked] = process.argv.slice(2);
if (!obsidian || !fs.existsSync(path.join(obsidian, 'obsidian')))
	throw new Error('Say where the unpacked Obsidian is: npx tsx scripts/themes/photograph.mjs /path/to/obsidian-1.16.2');

const newest = fs.readdirSync(LIST).filter((file) => file.endsWith('.json')).sort().at(-1);
const listed = JSON.parse(fs.readFileSync(path.join(LIST, newest), 'utf-8'));
const known = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf-8')) : {};
const ids = themeIds(listed);
const wanted = asked.filter((word) => !word.startsWith('--'));
/** False too after a run that was stopped halfway */
const hasPictures = (id) =>
	known[id].pictures.every((mode) => fs.existsSync(path.join(PICTURES, `${id}-${mode}.avif`)));
const todo = listed
	.map(({ name, author, repo, modes }, i) => ({ id: ids[i], name, author, repo, modes }))
	.filter(({ id, repo }) =>
		wanted.length ? wanted.includes(id) : asked.includes('--all') || known[id]?.repo !== repo || !hasPictures(id)
	);

const NOTE = `Start seeds in **late February** and move them outside *after the last frost*. More in [[Compost]] and [[Tomatoes]]. #garden #spring

## This week

- [x] Order bean seeds
- [ ] Turn the compost
- [ ] Mend the south fence

> [!tip] Water early
> Plants lose less of it before the sun is up.

## Beds

| Bed   | Plant    | Sow      |
| ----- | -------- | -------- |
| North | Beans    | April 12 |
| South | Tomatoes | March 3  |

> A garden is never finished.

\`\`\`js
const beds = ["north", "south"];
beds.forEach((bed) => water(bed)); // every morning
\`\`\`
`;
const OTHER_NOTES = [
	'Garden/Tomatoes',
	'Garden/Compost',
	'Recipes/Lentil soup',
	'Recipes/Flatbread',
	'Trips/Lisbon',
	'Reading list',
	'Weekly review',
	'Packing'
];

/** Fonts that mean "whatever the computer has", as in Obsidian's own list */
const NO_CHOICE =
	/^(\?\?|ui-.*|-apple-system|BlinkMacSystemFont|system-ui|inherit|initial|unset|var\(.*|sans-serif|serif|monospace|cursive|fantasy|emoji|math)$/i;
/** The first font that is named, unless the theme would rather have the computer's own */
function firstFont(list) {
	const first = (list ?? '')
		.split(',')
		.map((font) => font.trim().replace(/^["']|["']$/g, '').trim())
		.find((font) => font && font !== '??');
	return first && !NO_CHOICE.test(first) ? first : undefined;
}

async function styleSheet(repo) {
	for (const file of ['theme.css', 'obsidian.css']) {
		const response = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/${file}`);
		if (response.ok) return await response.text();
	}
	return null;
}

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'themes-'));
fs.mkdirSync(PICTURES, { recursive: true });
let failed = 0;

async function open(worker) {
	const vault = path.join(temporary, `${worker}`, 'Notes');
	const settings = path.join(temporary, `${worker}`, 'settings');
	fs.mkdirSync(path.join(vault, '.obsidian', 'themes'), { recursive: true });
	fs.mkdirSync(settings);
	for (const note of OTHER_NOTES) {
		fs.mkdirSync(path.dirname(path.join(vault, note)), { recursive: true });
		fs.writeFileSync(path.join(vault, `${note}.md`), 'A made-up note.\n');
	}
	fs.writeFileSync(path.join(vault, 'Garden plan.md'), NOTE);
	fs.writeFileSync(
		path.join(settings, 'obsidian.json'),
		JSON.stringify({ vaults: { [`${worker}`.padStart(16, 'a')]: { path: vault, ts: Date.now(), open: true } } })
	);
	const port = FIRST_PORT + worker;
	const command = [
		path.resolve(obsidian, 'obsidian'),
		'--no-sandbox',
		'--disable-gpu',
		`--user-data-dir=${settings}`,
		`--remote-debugging-port=${port}`
	];
	const screen = process.env.DISPLAY ? [] : ['xvfb-run', '-a', '-s', '-screen 0 1400x900x24'];
	const [program, ...rest] = [...screen, ...command];
	// A group of its own, so that stopping it also stops the screen and Obsidian's helpers
	const running = spawn(program, rest, { stdio: 'ignore', detached: true });
	for (let tries = 0; ; tries++) {
		await new Promise((resolve) => setTimeout(resolve, 1000));
		try {
			const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
			const page = browser.contexts()[0].pages()[0];
			await page.waitForFunction(() => window.app?.workspace?.layoutReady, null, { timeout: 30000 });
			return { page, vault, stop: () => process.kill(-running.pid) };
		} catch (error) {
			if (tries < 60) continue;
			process.kill(-running.pid);
			throw error;
		}
	}
}

/** Obsidian's names for its two modes */
const setMode = (page, mode) =>
	page.evaluate((name) => window.app.changeTheme(name), mode === 'dark' ? 'obsidian' : 'moonstone');

async function work(worker) {
	const { page, vault, stop } = await open(worker);
	try {
		await page.evaluate(async () => {
			const { workspace, vault } = window.app;
			await workspace.getLeaf(false).openFile(vault.getAbstractFileByPath('Garden plan.md'), {
				state: { mode: 'preview' }
			});
			workspace.rightSplit.collapse();
			workspace.leftSplit.expand();
		});
		const tools = await page.context().newCDPSession(page);
		await tools.send('Emulation.setDeviceMetricsOverride', { ...PICTURE, deviceScaleFactor: 1, mobile: false });
		const app = await page.evaluate(() => navigator.userAgent.match(/obsidian\/(\S+)/)[1]);

		for (let theme = todo.shift(); theme; theme = todo.shift()) {
			const { id, name, author, repo, modes } = theme;
			try {
				const css = await styleSheet(repo);
				if (!css) throw new Error('no style sheet');
				const folder = path.join(vault, '.obsidian', 'themes', id);
				fs.mkdirSync(folder, { recursive: true });
				fs.writeFileSync(path.join(folder, 'theme.css'), css);
				fs.writeFileSync(
					path.join(folder, 'manifest.json'),
					JSON.stringify({ name: id, version: '1.0.0', minAppVersion: '0.0.0', author: 'Its maker' })
				);
				await setMode(page, modes[0]);
				await page.evaluate(async (id) => {
					await window.app.customCss.readThemes();
					window.app.customCss.setTheme(id);
				}, id);
				await page.waitForFunction(
					([id, length]) => {
						const { theme, styleEl } = window.app.customCss;
						return theme === id && Math.abs(styleEl.textContent.length - length) < 50;
					},
					[id, css.length],
					{ timeout: 15000 }
				);
				// Fonts and pictures from other sites take a moment
				const remote = /url\(\s*['"]?https?:|@import/.test(css);
				let fonts;
				for (const [i, mode] of modes.entries()) {
					if (i) await setMode(page, mode);
					await page.waitForTimeout(remote ? (i ? 1500 : 3000) : 600);
					await Promise.race([page.evaluate(() => document.fonts.ready.then(() => true)), page.waitForTimeout(6000)]);
					const isDark = await page.evaluate(() => document.body.classList.contains('theme-dark'));
					if (isDark !== (mode === 'dark')) throw new Error(`did not change to ${mode}`);
					fonts ??= await page.evaluate(() => {
						const of = (where) => {
							const element = document.querySelector(`.markdown-preview-view ${where}`);
							return element && getComputedStyle(element).fontFamily;
						};
						return { text: of('p'), heading: of('h2'), code: of('pre code') };
					});
					if (LEFT_OUT[id]?.includes(mode)) continue;
					const { data } = await tools.send('Page.captureScreenshot', { format: 'png' });
					fs.writeFileSync(path.join(temporary, `${id}-${mode}.png`), Buffer.from(data, 'base64'));
				}
				const named = Object.entries(fonts).flatMap(([place, list]) => {
					const font = firstFont(list);
					return font ? [[place, font]] : [];
				});
				known[id] = {
					name,
					author,
					repo,
					modes,
					taken: new Date().toISOString().slice(0, 10),
					app,
					pictures: ['dark', 'light'].filter((mode) => modes.includes(mode) && !LEFT_OUT[id]?.includes(mode)),
					...(css.includes('@settings') && { settings: true }),
					...(named.length && { fonts: Object.fromEntries(named) })
				};
				fs.rmSync(folder, { recursive: true });
			} catch (error) {
				failed++;
				console.log(`${name} (${repo}): ${error.message.split('\n')[0]}`);
			}
		}
	} finally {
		stop();
	}
}

try {
	await Promise.all(Array.from({ length: Math.min(AT_ONCE, todo.length) }, (_, worker) => work(worker)));
	// AVIF keeps the colors of small text, which WebP and JPEG blur
	const shrink = `
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image
def save(path):
    Image.open(path).convert("RGB").save(Path(sys.argv[2]) / f"{path.stem}.avif", quality=60, speed=6, subsampling="4:4:4")
with ProcessPoolExecutor() as pool:
    list(pool.map(save, Path(sys.argv[1]).glob("*.png")))
`;
	const { status } = spawnSync('python3', ['-I', '-c', shrink, temporary, PICTURES], { stdio: 'inherit' });
	// Null when it was stopped
	if (status !== 0) throw new Error('The pictures were not made smaller, so nothing was saved');
	const all = Object.entries(known).sort(([a], [b]) => (a < b ? -1 : 1));
	fs.writeFileSync(
		OUT,
		`{\n${all.map(([id, theme]) => `${JSON.stringify(id)}: ${JSON.stringify(theme)}`).join(',\n')}\n}\n`
	);
	console.log(`${all.length} themes with photographs, ${failed} failed`);
} finally {
	fs.rmSync(temporary, { recursive: true, force: true });
}
