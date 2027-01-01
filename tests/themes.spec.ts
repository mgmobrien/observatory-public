import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import {
	familyOf,
	mainColor,
	placeDots,
	findDepartedThemes,
	prepareThemePages,
	prepareThemes,
	themeIds,
	themesMarkdown,
	unpack,
	type Theme
} from '../src/lib/themes';

const look = {
	page: '#1e1e1e',
	side: '#262626',
	text: '#dadada',
	sideText: '#bababa',
	heading: '#dadada',
	heading2: '#dadada',
	link: '#8b6cef',
	tag: '#8b6cef',
	accent: '#8b6cef',
	bold: '#dadada',
	follows: ['link', 'tag', 'accent']
};

test('Colors get the names that people would give them', () => {
	const names = ['#e5484d', '#f0883e', '#f8c537', '#15d00d', '#0d9488', '#2d82cd', '#a855f7', '#ff79c6', '#ffccbc'];
	expect(names.map((color) => familyOf(color).id)).toEqual(
		['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'pink']
	);
});

test("A theme's main color is the one it uses most, and a color that follows Obsidian's is none", () => {
	const theme = { repo: 'a/b', dark: { ...look, heading: '#bf616a', accent: '#2d82cd', link: '#2d82cd', follows: [] } };
	expect(mainColor('Plain', theme)).toBe('#2d82cd');
	expect(mainColor('Something Red', theme)).toBe('#bf616a');
	expect(mainColor('Plain', { repo: 'a/b', dark: look })).toBeUndefined();
	expect(mainColor('Plain', undefined)).toBeUndefined();
});

test('A missing count stays unknown, and colors of another repository are not used', () => {
	const data = prepareThemes(
		[
			{ name: 'New', author: 'A | B', repo: 'x/new', modes: ['light'] },
			{ name: 'Old', author: 'C', repo: 'Y/old', modes: ['light', 'dark'] }
		],
		{ fetched_at: '2026-12-24T16:23:02Z', downloads: { Old: 5 } },
		{ New: { repo: 'z/new', dark: { ...look, link: '#2d82cd', follows: [] } } },
		(login) => login === 'y'
	);
	expect(data.themes.map(({ name, downloads, rank }) => [name, downloads, rank])).toEqual([
		['Old', 5, 1],
		['New', null, 2]
	]);
	expect(data.themes[0]).toMatchObject({ maker: 'y', modes: ['dark', 'light'] });
	expect(data.themes[1].color).toBeUndefined();
	expect(themesMarkdown(data)).toContain('| 2 | New | new | A \\| B | unknown | light |');
});

test('Ink that nobody could read on the page takes the color of the text', () => {
	const inks = { ...look, tag: '#000000', heading: '#e06c75' };
	const { themes } = prepareThemes(
		[{ name: 'Dark', author: 'A', repo: 'a/dark', modes: ['dark'] }],
		{ fetched_at: '2026-12-24T16:23:02Z', downloads: {} },
		{ Dark: { repo: 'a/dark', dark: inks } },
		() => false
	);
	expect(unpack(themes[0].dark!)).toMatchObject({ tag: look.text, heading: '#e06c75' });
});

test('Each theme has an address of its own, and never that of a color', () => {
	expect(themeIds(['Rosé Pine', 'Red', 'Rose Pine', "Tom's Theme", 'ROSE pine'].map((name) => ({ name })))).toEqual([
		'rose-pine',
		'red-theme',
		'rose-pine-theme',
		'toms-theme',
		'rose-pine-2'
	]);
});

test('The page of a theme shows what looks like it, and stays when the theme leaves the list', () => {
	const colors = (repo: string, page: string) => ({ repo, dark: { ...look, page } });
	const file = { Navy: colors('a/navy', '#101a3a'), Night: colors('b/night', '#111b3b'), Wine: colors('a/wine', '#3a1010') };
	const listed = Object.entries(file).map(([name, { repo }]) => ({ name, author: 'A', repo, modes: ['dark' as const] }));
	const themes = prepareThemes(
		listed,
		{ fetched_at: '2026-12-24T16:23:02Z', downloads: { Navy: 1, Night: 2, Wine: 3 } },
		file,
		() => false
	);
	const gone = { name: 'Gone', author: 'G', repo: 'g/gone', modes: ['dark' as const] };
	const pages = prepareThemePages(
		themes,
		file,
		{ gone: { ...gone, taken: '2026-12-25', app: '1.16.2', pictures: ['dark'] } },
		// Never photographed, and one that came back
		{ plain: { ...gone, name: 'Plain' }, wine: { ...gone, name: 'Wine' } }
	);
	expect(pages.map(({ theme, left }) => [theme.id, left])).toEqual([
		['wine', undefined],
		['night', undefined],
		['navy', undefined],
		['plain', true],
		['gone', true]
	]);
	const navy = pages.find(({ theme }) => theme.id === 'navy')!;
	expect(navy.others.map(({ id }) => id)).toEqual(['wine']);
	expect(navy.similar.map(({ id }) => id)).toEqual(['wine', 'night']);
	expect(pages.at(-1)).toMatchObject({ similar: [], photographed: { pictures: ['dark'] } });
});

test('A theme is remembered when it leaves the list, until it comes back', () => {
	const [one, two, three] = ['One', 'Two', 'Three'].map((name) => ({
		name,
		author: 'A',
		repo: `a/${name}`,
		modes: ['dark' as const]
	}));
	const left = findDepartedThemes([[one, two], [two]], { three });
	expect(left).toEqual({ one, three });
	// The site's own copy holds only the newest list
	expect(findDepartedThemes([[two, three]], left)).toEqual({ one });
});

test('No two dots touch, and all stay inside the chart', () => {
	const themes = Array.from({ length: 120 }, (_, i) => ({
		name: `${i}`,
		rank: i + 1,
		downloads: 100000 / (i + 1),
		...(i % 3 && { color: i % 2 ? '#2d82cd' : '#e5484d' })
	})) as Theme[];
	const { dots, reach } = placeDots(themes, { length: 340, largest: 25, smallest: 3, gray: 84 });
	expect(dots).toHaveLength(120);
	for (const [i, a] of dots.entries()) {
		expect(a.along - a.radius).toBeGreaterThanOrEqual(-0.01);
		expect(a.along + a.radius).toBeLessThanOrEqual(340.01);
		expect(Math.abs(a.across) + a.radius).toBeLessThanOrEqual(reach);
		for (const b of dots.slice(i + 1))
			expect(Math.hypot(a.along - b.along, a.across - b.across)).toBeGreaterThan(a.radius + b.radius);
	}
});

test('Someone can read a theme from the chart, search all themes and pick a color', async ({ page }) => {
	await page.goto('/themes', { waitUntil: 'networkidle' });
	await expect(page.locator('h1')).toContainText(/is the most downloaded of [\d,]+ Obsidian themes/);

	const picked = page.locator('[data-picked] h2');
	const first = await picked.innerText();
	const chart = page.getByRole('img', { name: /themes by color, larger when downloaded more/ });
	await chart.focus();
	await page.keyboard.press('Home');
	await expect(picked).not.toHaveText(first);

	// Among the least downloaded, so it is only found once the whole list has been fetched
	await page.getByLabel('Find a theme by its name or maker').fill('retro relay');
	await expect(page.locator('article')).toHaveCount(1);
	await expect(page.locator('#list-title')).toContainText('1 theme,');

	await page.getByRole('navigation', { name: 'Themes by color' }).getByRole('link', { name: /Pink/ }).click();
	await expect(page).toHaveURL(/\/themes\/pink$/);
	await expect(page.locator('h1')).toContainText('pink Obsidian themes');
	await expect(page).toHaveTitle('Pink Obsidian themes by downloads | Observatory');
	await expect(picked).toHaveText(await page.locator('article h3').first().innerText());
});

test('The themes fit on the narrowest phones', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 800 });
	await page.goto('/themes');
	await expect(page.locator('article').first()).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('The list for agents has every theme', async ({ request }) => {
	const text = await (await request.get('/themes.md')).text();
	expect(text).toMatch(/\| 1 \| .+ \| https:\/\/github\.com\//);
	expect(text.match(/^\| \d+ \|/gm)!.length).toBeGreaterThan(1000);
});

test('A theme has a page with pictures in both modes', async ({ page, request }) => {
	// Themes leave the list too, so this takes the most downloaded one that is photographed in both modes
	const { themes } = await (await request.get('/observatory/page-data/themes.json')).json();
	const { id, name, author } = themes.find(
		({ id }: { id: string }) => ['dark', 'light'].every((mode) => fs.existsSync(`static/theme-pictures/${id}-${mode}.avif`))
	);
	await page.goto('/themes', { waitUntil: 'networkidle' });
	await page.locator('article h3').getByRole('link', { name, exact: true }).first().click();
	await expect(page).toHaveURL(`/themes/${id}`);
	await expect(page.locator('h1')).toHaveText(name);
	await expect(page).toHaveTitle(`${name}: Obsidian theme by ${author} | Observatory`);

	const dark = page.getByRole('img', { name: /in dark mode/ });
	const light = page.getByRole('img', { name: /in light mode/ });
	await expect(dark).toBeVisible();
	await expect.poll(() => dark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200);
	await page.getByRole('button', { name: 'Light' }).click();
	await expect(light).toBeVisible();
	await expect(dark).toBeHidden();
	await expect.poll(() => light.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200);

	expect(await (await request.get(`/themes/${id}.md`)).text()).toContain(`/theme-pictures/${id}-dark.avif`);
	expect((await request.get('/themes/no-such-theme')).status()).toBe(404);
});

test('Every picture that a theme page names exists', () => {
	const photographed: Record<string, { pictures: string[] }> = JSON.parse(
		fs.readFileSync('src/lib/data/theme-photographs.json', 'utf-8')
	);
	const missing = Object.entries(photographed)
		.flatMap(([id, { pictures }]) => pictures.map((mode) => `${id}-${mode}.avif`))
		.filter((file) => !(fs.statSync(`static/theme-pictures/${file}`, { throwIfNoEntry: false })?.size ?? 0));
	expect(missing).toEqual([]);
});
