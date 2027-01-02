import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { loadoutPath, readLoadouts } from '../src/lib/visitor-loadouts';
import { KNOWN } from './listed';

const [loadout] = readLoadouts(
	JSON.parse(fs.readFileSync('src/lib/data/observatory-derived/visitor-loadouts.json', 'utf-8'))
);

/** Every page on the site, as an address or, for pages made from data, a route with [brackets] */
const routes = fs
	.readdirSync('src/routes', { recursive: true, encoding: 'utf-8' })
	.filter((file) => file.endsWith('+page.svelte'))
	.map((file) => `/${file.replace(/\/?\+page\.svelte$/, '')}`)
	// A page someone saved fills the window, and its own bar leads back (tests/saved-pages.spec.ts)
	.filter((route) => route !== '/p/[id]')
	// Only for the people who run the site, so nothing leads there (tests/inbox.spec.ts)
	.filter((route) => route !== '/inbox')
	// These pages come from visitors, so there may be none
	.filter((route) => route !== '/loadouts/from/[login]' || loadout);

/** One real page for each route with brackets. Add one here when you add such a route. */
const examples: Record<string, { path: string; crumbs: string[] }> = {
	'/plugins/[pluginId]': {
		path: '/plugins/dataview',
		crumbs: ['Home', 'Plugins', 'Dataview']
	},
	'/plugins/[pluginId]/changes': {
		path: '/plugins/realclaudian/changes',
		crumbs: ['Home', 'Plugins', 'Claudian', 'What changed']
	},
	'/plugins/[pluginId=blocked]': {
		path: '/plugins/team-relay-sync',
		crumbs: ['Home', 'Plugins', 'Team Relay Sync']
	},
	'/categories/[categoryId]': {
		path: '/categories/ai-assistance',
		crumbs: ['Home', 'Categories', 'AI Assistance']
	},
	'/categories/[categoryId]/[subcategoryId]': {
		path: '/categories/task-management/kanban',
		crumbs: ['Home', 'Categories', 'Task & Project Management', 'Kanban boards']
	},
	'/categories/[categoryId]/all': {
		path: '/categories/ai-assistance/all',
		crumbs: ['Home', 'Categories', 'AI Assistance', 'All plugins']
	},
	'/awards/[month]': {
		path: '/awards/2026-11',
		crumbs: ['Home', 'Awards', 'November 2026']
	},
	'/awards/[month]/[fieldId]': {
		path: '/awards/2026-11/bases-lists',
		crumbs: ['Home', 'Awards', 'November 2026', 'Bases and lists of notes']
	},
	'/guides/[slug]': {
		path: '/guides/sidenotes',
		crumbs: ['Home', 'Guides', 'How do you show footnotes as sidenotes in Obsidian?']
	},
	'/loadouts/[person]': {
		path: '/loadouts/andrej-karpathy',
		crumbs: ['Home', 'Loadouts', 'Andrej Karpathy']
	},
	'/loadouts/vaults/[vault]': {
		path: '/loadouts/vaults/research-vault',
		crumbs: ['Home', 'Loadouts', 'Research Vault']
	},
	'/themes/[theme]': {
		path: '/themes/minimal',
		crumbs: ['Home', 'Themes', 'Minimal']
	},
	'/themes/[color=color]': {
		path: '/themes/pink',
		crumbs: ['Home', 'Themes', 'Pink themes']
	},
	'/makers/[login]': {
		path: `/makers/${KNOWN.maker}`,
		crumbs: ['Home', 'Plugin makers', KNOWN.author]
	}
};

if (loadout)
	examples['/loadouts/from/[login]'] = { path: loadoutPath(loadout.who), crumbs: ['Home', 'Loadouts', loadout.who] };

for (const route of routes.filter((route) => route !== '/')) {
	test(`${route} has breadcrumbs that lead back`, async ({ page, request }) => {
		const example = examples[route];
		expect(route.includes('[') && !example, `add an example of ${route} to this test`).toBe(false);
		const path = example?.path ?? route;
		await page.goto(path);

		const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
		await expect(
			trail,
			`${route} has no place in src/lib/navigation.ts, so nobody can find their way back from it`
		).toBeVisible();
		const names = (await trail.getByRole('listitem').allInnerTexts()).map((name) => name.trim());
		if (example) expect(names).toEqual(example.crumbs);
		expect(names[0]).toBe('Home');

		const links = await trail
			.getByRole('link')
			.evaluateAll((all) => all.map((a) => a.getAttribute('href')!));
		for (const link of links) expect((await request.get(link)).status(), link).toBe(200);

		// What search engines read has to say the same
		const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
		const lists = schemas.map((s) => JSON.parse(s)).filter((s) => s['@type'] === 'BreadcrumbList');
		expect(lists).toHaveLength(1);
		const items = lists[0].itemListElement;
		expect(items.map((item: { name: string }) => item.name)).toEqual(names);
		expect(items.at(-1).item).toBe(`https://observatory.md${path}`);
	});
}

test('the menu and the footer lead to every page that stands on its own', async ({ page }) => {
	await page.goto('/');
	const linksIn = (selector: string) =>
		page.locator(selector).evaluateAll((all) => all.map((a) => a.getAttribute('href')));
	const [menu, footer] = [await linksIn('header details a'), await linksIn('footer a')];
	const own = routes.filter(
		(route) => route !== '/' && !route.includes('[') && !/^\/guides\/./.test(route)
	);
	for (const route of own) {
		expect(menu, 'menu').toContain(route);
		expect(footer, 'footer').toContain(route);
	}
});

for (const [name, viewport] of Object.entries({
	phone: { width: 360, height: 640 },
	desktop: { width: 1280, height: 720 }
})) {
	test(`the menu works on a ${name}`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.goto('/plugins/dataview', { waitUntil: 'networkidle' });
		const menu = page.locator('header details');
		const button = menu.locator('summary');
		const loadouts = menu.getByRole('link', { name: 'Loadouts' });

		await button.click();
		await expect(loadouts).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(loadouts).toBeHidden();
		await expect(button).toBeFocused();

		await button.click();
		await page.mouse.click(viewport.width / 2, viewport.height - 5);
		if (name === 'desktop') await expect(loadouts).toBeHidden();
		else await page.keyboard.press('Escape');

		await button.click();
		await loadouts.click();
		await expect(page).toHaveURL(/\/loadouts$/);
		await expect(loadouts).toBeHidden();
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
		).toBe(true);
	});
}

test('the bar behind the navigation appears on scrolling, without moving anything', async ({ page }) => {
	await page.goto('/plugins/dataview', { waitUntil: 'networkidle' });
	const bar = () =>
		page.locator('header').first().evaluate((node) => Number(getComputedStyle(node, '::before').opacity));
	const height = () => page.evaluate(() => document.documentElement.scrollHeight);
	const before = await height();
	expect(await bar()).toBe(0);

	await page.evaluate(() => scrollTo(0, 400));
	await expect.poll(bar).toBe(1);
	expect(await height()).toBe(before);

	await page.evaluate(() => scrollTo(0, 0));
	await expect.poll(bar).toBe(0);
	await page.locator('header details summary').click();
	await expect.poll(bar).toBe(1);
	expect(
		await page.locator('header').first().evaluate((node) => getComputedStyle(node, '::before').backgroundColor),
		'an open menu hangs from a solid bar'
	).toMatch(/^rgb\(/);
});

for (const [route, width] of [['/loadouts', 375], ['/themes', 320]] as const) {
	test(`the share button on ${route} stands clear of the title at ${width} pixels`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto(route);
		const button = await page.locator('[data-breadcrumbs] button').first().boundingBox();
		// Where the words end, not their box, which can be as wide as the page
		const words = await page.locator('main h1, main h1 + p').evaluateAll((nodes) =>
			nodes.flatMap((node) => {
				const range = document.createRange();
				range.selectNodeContents(node);
				return [...range.getClientRects()].map(({ top, bottom, right }) => ({ top, bottom, right }));
			})
		);
		expect(words.length).toBeGreaterThan(0);
		for (const { top, bottom, right } of words) {
			if (bottom > button!.y && top < button!.y + button!.height) expect(right).toBeLessThanOrEqual(button!.x);
		}
	});
}

test('a page that does not exist still leads home', async ({ page }) => {
	expect((await page.goto('/no-such-page'))?.status()).toBe(404);
	const trail = page.getByRole('navigation', { name: 'Breadcrumbs' });
	await expect(trail.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
	await expect(trail).toContainText('Page not found');
	await expect(page.getByRole('link', { name: 'Search the plugins' })).toHaveAttribute(
		'href',
		'/plugins'
	);
});
