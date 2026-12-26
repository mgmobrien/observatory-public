import { monthName } from '$lib/awards';
import { guides } from '$lib/guides/guides';

/**
 * Where every page sits on the site. The menu, the footer and the breadcrumbs are all built from
 * this file, and tests/navigation.spec.ts fails when a page is missing from it.
 */
export interface NavPage {
	path: string;
	/** What the page is called in the menu, the footer and the breadcrumbs */
	label: string;
	/** One line for the menu */
	about: string;
	/** In the header beside the menu: always, on all but the narrowest phones, or on wide screens */
	pinned?: 'always' | 'phone' | 'wide';
	/** The page above it, when that isn't the homepage */
	parent?: string;
	/** For a page narrower than the rest, its width class, so that the breadcrumbs line up with it */
	width?: string;
}

export interface NavGroup {
	title: string;
	pages: NavPage[];
}

export const navGroups: NavGroup[] = [
	{
		title: 'Find a plugin or theme',
		pages: [
			{
				path: '/plugins',
				label: 'Plugins',
				about: 'Search and compare all of them',
				pinned: 'always'
			},
			{
				path: '/leaders',
				label: 'Most downloaded',
				about: 'The leaders over any period',
				parent: '/plugins'
			},
			{
				path: '/categories',
				label: 'Categories',
				about: 'Plugins grouped by what they do',
				pinned: 'phone'
			},
			{
				path: '/guides',
				label: 'Guides',
				about: 'Which plugin to choose for a job',
				pinned: 'wide'
			},
			{
				path: '/loadouts',
				label: 'Loadouts',
				about: 'Vaults to open, and what people use'
			},
			{
				path: '/makers',
				label: 'Plugin makers',
				about: 'Everything one person has made'
			},
			{
				path: '/unlisted',
				label: 'Not in the store',
				about: 'Plugins you only find on GitHub',
				parent: '/plugins'
			},
			{
				path: '/themes',
				label: 'Themes',
				about: 'By downloads and by color'
			}
		]
	},
	{
		title: 'See what changed',
		pages: [
			{
				path: '/this-week',
				label: 'This week',
				about: 'Who gained, who leads, what is new'
			},
			{
				path: '/awards',
				label: 'Awards',
				about: 'The most downloaded of each month'
			},
			{
				path: '/new',
				label: 'New plugins',
				about: 'Added in the last seven days',
				pinned: 'wide'
			},
			{
				path: '/updates',
				label: 'Updates',
				about: 'Plugins with new versions',
				pinned: 'wide'
			},
			{
				path: '/following',
				label: 'Following',
				about: 'The plugins you pick, on one page',
				pinned: 'wide'
			},
			{
				path: '/customize',
				label: 'Make your own',
				about: 'A page your agent builds for you'
			},
			{
				path: '/boom',
				label: 'The plugin boom',
				about: 'How fast plugin making grows, in Obsidian and elsewhere'
			},
			{
				path: '/departed',
				label: 'Departed plugins',
				about: "No longer in Obsidian's list",
				parent: '/plugins'
			}
		]
	},
	{
		title: 'About the site',
		pages: [
			{
				path: '/requests',
				label: 'Send feedback',
				about: 'Tell us what is missing or wrong',
				width: 'max-w-3xl'
			},
			{
				path: '/take-ownership',
				label: 'Take ownership',
				about: 'For makers: decide what your page says',
				parent: '/makers',
				width: 'max-w-3xl'
			},
			{
				path: '/how-we-make-this',
				label: 'How we make this',
				about: 'Who runs it, and how it is checked',
				width: 'max-w-3xl'
			},
			{
				path: '/data',
				label: 'Data for agents',
				about: 'Free files that anyone can read',
				width: 'max-w-4xl'
			},
			{
				path: '/privacy',
				label: 'Privacy',
				about: 'What we count, without cookies',
				width: 'max-w-3xl'
			}
		]
	}
];

const pages = new Map(navGroups.flatMap((group) => group.pages).map((page) => [page.path, page]));

export const pinnedPages = [...pages.values()].filter((page) => page.pinned);

export const isMenuPage = (path: string) => pages.has(path);

export interface Crumb {
	label: string;
	path: string;
}

export interface Trail {
	/** From the homepage down to the page itself */
	crumbs: Crumb[];
	width: string;
}

type PageData = Record<string, any>;

/** Pages below the ones in the menu, by route. Each gives its parent and how to name it. */
const childPages: Record<
	string,
	{ parent: (data: PageData) => string; label: (data: PageData) => string }
> = {
	'/plugins/[pluginId]': {
		parent: () => '/plugins',
		label: (data) => data.metadata.name
	},
	'/plugins/[pluginId]/changes': {
		parent: (data) => `/plugins/${data.id}`,
		label: () => 'What changed'
	},
	'/plugins/[pluginId=blocked]': {
		parent: () => '/plugins',
		label: (data) => data.facts.name
	},
	'/categories/[categoryId]': {
		parent: () => '/categories',
		label: (data) => data.category.name
	},
	'/categories/[categoryId]/all': {
		parent: (data) => `/categories/${data.category.id}`,
		label: () => 'All plugins'
	},
	'/categories/[categoryId]/[subcategoryId]': {
		parent: (data) => `/categories/${data.category.id}`,
		label: (data) => data.subcategory.name
	},
	'/awards/[month]': {
		parent: () => '/awards',
		label: (data) => monthName(data.month)
	},
	'/awards/[month]/[fieldId]': {
		parent: (data) => `/awards/${data.month}`,
		label: (data) => data.award.name
	},
	'/loadouts/[person]': {
		parent: () => '/loadouts',
		label: (data) => data.person.name
	},
	'/loadouts/from/[login]': {
		parent: () => '/loadouts',
		label: (data) => data.loadout.who
	},
	'/loadouts/vaults/[vault]': {
		parent: () => '/loadouts',
		label: (data) => data.vault.name
	},
	'/themes/[theme]': {
		parent: () => '/themes',
		label: (data) => data.theme.name
	},
	'/themes/[color=color]': {
		parent: () => '/themes',
		label: (data) => `${data.family.name} themes`
	},
	'/makers/[login]': {
		parent: () => '/makers',
		label: (data) => data.maker.name
	}
};

const HOME: Crumb = { label: 'Home', path: '/' };

function trailTo(path: string, data: PageData): Crumb[] {
	const page = pages.get(path);
	if (page)
		return [...(page.parent ? trailTo(page.parent, data) : [HOME]), { label: page.label, path }];
	// The only parents outside the menu are a plugin, above its changes, a month of awards and a category
	if (path.startsWith('/plugins/')) return [...trailTo('/plugins', data), { label: data.name, path }];
	if (path.startsWith('/awards/')) return [...trailTo('/awards', data), { label: monthName(data.month), path }];
	return [...trailTo('/categories', data), { label: data.category.name, path }];
}

/** The way from the homepage to a page, or null for the homepage and for pages that have no place here */
export function trailFor(route: string | null, path: string, data: PageData): Trail | null {
	if (!route || route === '/') return null;

	const page = pages.get(route);
	if (page) return { crumbs: trailTo(route, data), width: page.width ?? '' };

	const child = childPages[route];
	if (child) {
		return {
			crumbs: [...trailTo(child.parent(data), data), { label: child.label(data), path }],
			width: ''
		};
	}

	const guide = guides.find((guide) => route === `/guides/${guide.slug}`);
	if (guide) {
		return {
			crumbs: [...trailTo('/guides', data), { label: guide.title, path }],
			width: 'max-w-[1240px]'
		};
	}
	return null;
}

/** The same trail for search engines, as https://schema.org/BreadcrumbList */
export function breadcrumbSchema(crumbs: Crumb[]): string {
	return JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: crumbs.map(({ label, path }, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: label,
			item: `https://observatory.md${path === '/' ? '' : path}`
		}))
		// A plugin's name must not be able to end the script tag
	}).replace(/</g, '\\u003c');
}
