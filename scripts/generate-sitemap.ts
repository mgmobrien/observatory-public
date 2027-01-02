import fs from 'fs';
import path from 'path';
import { blockedPlugins } from '../src/lib/blocked-plugins';
import { guides } from '../src/lib/guides/guides';
import { LIVE_GUIDE } from '../src/lib/guides/live';
import visitorLoadouts from '../src/lib/data/observatory-derived/visitor-loadouts.json';
import { loadoutPath, readLoadouts } from '../src/lib/visitor-loadouts';
import { people } from '../src/lib/loadouts/people';
import { isGone, vaultPath } from '../src/lib/shared-vaults';
import { families } from '../src/lib/themes';
import { readEntries, readFound } from './shared-vaults/read';

const SITE_URL = 'https://observatory.md';

interface RouteConfig {
	priority: number;
	changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
}

const routePriorities: Record<string, number> = {
	'/': 1.0,
	'/plugins': 0.8,
	'/categories': 0.8,
	'/plugins/*': 0.7,
	'/categories/*': 0.7
};

const changeFrequencies: Record<string, RouteConfig['changefreq']> = {
	'/': 'daily',
	'/plugins': 'daily',
	'/categories': 'daily',
	'/plugins/*': 'daily',
	'/categories/*': 'daily'
};

const DEFAULT_PRIORITY = 0.5;
const DEFAULT_CHANGEFREQ: RouteConfig['changefreq'] = 'monthly';

function getRouteConfig(route: string): RouteConfig {
	const priority =
		routePriorities[route] ||
		Object.entries(routePriorities).find(
			([pattern]) => pattern.endsWith('*') && route.startsWith(pattern.slice(0, -1))
		)?.[1] ||
		DEFAULT_PRIORITY;

	const changefreq =
		changeFrequencies[route] ||
		Object.entries(changeFrequencies).find(
			([pattern]) => pattern.endsWith('*') && route.startsWith(pattern.slice(0, -1))
		)?.[1] ||
		DEFAULT_CHANGEFREQ;

	return { priority, changefreq };
}

/** The day every plugin page got a description of our own, so none has changed less recently */
const DESCRIBED = '2026-12-24';

/** Pages whose main content is a list or chart that every nightly update renews */
const RENEWED_DAILY = ['/', '/plugins', '/new', '/updates', '/this-week', '/leaders', '/categories'];

/**
 * When a page last really changed, for the pages where we know it. Search engines ignore these dates
 * on the whole site once some turn out wrong, so a page we aren't sure about gets none. New download
 * counts on a plugin's page aren't a change worth reading again, but a new version is.
 */
function getChangeDates(): Map<string, string> {
	const read = (file: string) => JSON.parse(fs.readFileSync(`static/observatory/${file}`, 'utf-8'));
	const dates = new Map<string, string>();

	for (const { slug, checked } of guides) {
		dates.set(`/guides/${slug}`, new Date(`${checked} UTC`).toISOString().slice(0, 10));
	}

	const updated: string = read('plugin-directory.json').lastUpdated.slice(0, 10);
	for (const route of [...RENEWED_DAILY, `/guides/${LIVE_GUIDE}`]) dates.set(route, updated);
	for (const { id } of read('category-metrics.json').categories) {
		dates.set(`/categories/${id}`, updated);
	}

	const files = [
		'uncategorized-plugins.json',
		...fs.readdirSync('static/observatory/plugin-history').map((file) => `plugin-history/${file}`)
	];
	for (const file of files) {
		const plugins: Record<string, { birthdate: string; versions?: Array<[string, string]> }> =
			read(file).plugins;
		for (const [id, { birthdate, versions = [] }] of Object.entries(plugins)) {
			const days = [DESCRIBED, birthdate, ...versions.map(([, day]) => day)];
			dates.set(`/plugins/${id}`, days.filter(Boolean).sort().at(-1)!);
		}
	}
	return dates;
}

/** For the people who run the site, and empty for everyone else */
const PRIVATE_PAGES = ['/inbox'];

function getStaticRoutes(): string[] {
	const routes: string[] = [];
	const routesDir = 'src/routes';

	function walk(dir: string) {
		const entries = fs.readdirSync(dir, { withFileTypes: true });
		for (const entry of entries) {
			const fullPath = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				walk(fullPath);
			} else if (entry.name === '+page.svelte') {
				const route = dir.replace(routesDir, '').replace(/\[.*\]/, '*') || '/';
				if (!route.includes('/*') && !PRIVATE_PAGES.includes(route)) {
					routes.push(route);
				}
			}
		}
	}

	walk(routesDir);
	return routes;
}

function getDynamicRoutes(): string[] {
	const vaultEntries = readEntries();
	const { vaults } = readFound();
	const routes: string[] = [
		...guides.filter(({ short }) => short).map(({ slug }) => `/guides/${slug}`),
		...people.map((person) => `/loadouts/${person.id}`),
		...readLoadouts(visitorLoadouts).map(({ who }) => loadoutPath(who)),
		...Object.keys(vaults)
			.filter((id) => id in vaultEntries && !isGone(vaults[id]) && vaults[id].plugins.some((plugin) => !blockedPlugins.has(plugin)))
			.map(vaultPath),
		...families.map(({ id }) => `/themes/${id}`)
	];

	try {
		const pluginDirectory = JSON.parse(
			fs.readFileSync('static/observatory/plugin-directory.json', 'utf-8')
		);
		const pluginIds = pluginDirectory.plugins.map((plugin: { id: string }) => plugin.id);
		pluginIds.forEach((id) => {
			routes.push(`/plugins/${id}`);
		});

		// Plugins that Obsidian lists but has no current stats for, as when one has just come back.
		// The directory leaves them out, but they have pages.
		const inDirectory = new Set(pluginIds);
		const listedFiles = [
			'uncategorized-plugins.json',
			...fs.readdirSync('static/observatory/plugin-history').map((file) => `plugin-history/${file}`)
		];
		for (const file of listedFiles) {
			const { plugins } = JSON.parse(fs.readFileSync(`static/observatory/${file}`, 'utf-8'));
			for (const id of Object.keys(plugins)) {
				if (!inDirectory.has(id)) routes.push(`/plugins/${id}`);
			}
		}

		// Written by generate-page-data.ts, which the nightly update doesn't run. The build does.
		const makersDir = 'static/observatory/page-data/makers';
		if (fs.existsSync(makersDir)) {
			for (const file of fs.readdirSync(makersDir)) {
				routes.push(`/makers/${file.slice(0, -'.json'.length)}`);
			}
		}

		const themesDir = 'static/observatory/page-data/themes';
		if (fs.existsSync(themesDir)) {
			for (const file of fs.readdirSync(themesDir)) {
				routes.push(`/themes/${file.slice(0, -'.json'.length)}`);
			}
		}

		// Not each award: a month's page has them all, and hundreds of short pages a year would drown the rest
		for (const file of fs.readdirSync('src/lib/data/observatory-derived/awards')) {
			routes.push(`/awards/${path.basename(file, '.json')}`);
		}

		const departed = JSON.parse(
			fs.readFileSync('static/observatory/departed-plugins.json', 'utf-8')
		);
		Object.keys(departed.plugins).forEach((id) => {
			routes.push(`/plugins/${id}`);
		});

		for (const [id, { page }] of blockedPlugins) if (!page) routes.push(`/plugins/${id}`);
		// Pages of release notes repeat what GitHub has, so only those with our own summary are listed
		const summaries = 'src/lib/data/changes-summaries';
		if (fs.existsSync(summaries)) {
			const known = new Set(routes);
			for (const file of fs.readdirSync(summaries)) {
				const page = `/plugins/${path.basename(file, '.json')}`;
				if (known.has(page)) routes.push(`${page}/changes`);
			}
		}

		const categoryMetrics = JSON.parse(
			fs.readFileSync('static/observatory/category-metrics.json', 'utf-8')
		);
		const categoryIds = categoryMetrics.categories.map((c: { id: string }) => c.id);
		categoryIds.forEach((id: string) => {
			routes.push(`/categories/${id}`);
			routes.push(`/categories/${id}/all`);
		});

		// Like the makers above, known only to the build
		const subcategoriesFile = 'static/observatory/page-data/subcategories.json';
		if (fs.existsSync(subcategoriesFile)) {
			const subcategories: Array<{ category: string; id: string }> = JSON.parse(
				fs.readFileSync(subcategoriesFile, 'utf-8')
			);
			for (const { category, id } of subcategories) routes.push(`/categories/${category}/${id}`);
		}
	} catch (error) {
		console.error('Error reading dynamic routes:', error);
	}

	return routes;
}

function generateSitemap() {
	const staticRoutes = getStaticRoutes();
	const dynamicRoutes = getDynamicRoutes();

	const allRoutes = [...staticRoutes, ...dynamicRoutes].sort();
	const changeDates = getChangeDates();

	const urlEntries = allRoutes.map((route) => {
		const { priority, changefreq } = getRouteConfig(route);
		const changed = changeDates.get(route);
		return `  <url>
    <loc>${SITE_URL}${route}</loc>${changed ? `\n    <lastmod>${changed}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
	});

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries.join('\n')}
</urlset>`;

	fs.writeFileSync('static/sitemap.xml', sitemap);
	console.log(`Sitemap generated: ${allRoutes.length} URLs written to static/sitemap.xml`);
}

generateSitemap();
