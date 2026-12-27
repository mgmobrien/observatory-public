/**
 * What one view of /plugins shows. The build uses it to write the view that opens without any
 * choices, so that most visits don't have to load every plugin. Imports are relative because
 * the build script runs outside Vite.
 */
import { packMembers, type SkyData, type SkyStar } from './downloads/sky';
import { ALWAYS_NAMED } from './our-plugins';
import type { DirectoryPageData, DirectoryPlugin } from './page-data';

/** Plugins that may get a name in the picture at the top, for each of its two colors */
const STAR_COUNT = 40;
const ITEMS_PER_PAGE = 50;

export interface DirectoryView {
	page: number;
	category: string;
	/** Counts only together with its category */
	subcategory: string;
	sortBy: string;
	sortDirection: string;
}

export const OPENING_VIEW: DirectoryView = {
	page: 1,
	category: '',
	subcategory: '',
	sortBy: 'week',
	sortDirection: 'desc'
};

function compareValues(a: any, b: any, sortBy: string, sortDirection: string): number {
	const aVal = a[sortBy];
	const bVal = b[sortBy];

	// Handle undefined/null values
	if (!aVal && aVal !== 0) return sortDirection === 'asc' ? -1 : 1;
	if (!bVal && bVal !== 0) return sortDirection === 'asc' ? 1 : -1;

	// Handle dates
	if (sortBy === 'birthdate') {
		const dateA = new Date(aVal).getTime();
		const dateB = new Date(bVal).getTime();
		return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
	}

	// Handle numbers
	if (typeof aVal === 'number' && typeof bVal === 'number') {
		return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
	}

	// Handle strings
	return sortDirection === 'asc'
		? String(aVal).localeCompare(String(bVal))
		: String(bVal).localeCompare(String(aVal));
}

type InSky = DirectoryPlugin & { sky: number };

const pickStars = (plugins: InSky[]): SkyStar[] =>
	[...plugins]
		.sort((a, b) => b.downloads - a.downloads)
		.filter(({ id }, rank) => rank < STAR_COUNT || id === ALWAYS_NAMED)
		.map(({ name, sky }) => ({ at: sky, name }));

/** The picture at the top, with the plugins of one category or of all of them */
function pictureOf(sky: SkyData, plugins: DirectoryPlugin[], category: string) {
	const shown = plugins.filter((plugin): plugin is InSky => plugin.sky !== undefined);
	const reviewed = shown.filter((plugin) => plugin.sky >= sky.reviewed);
	return {
		...sky,
		/** Position of the plugin that always gets its name, or null when it isn't listed */
		alwaysNamed: shown.find(({ id }) => id === ALWAYS_NAMED)?.sky ?? null,
		shown: shown.length,
		shownReviewed: reviewed.length,
		members: category
			? packMembers(
					shown.map((plugin) => plugin.sky),
					sky.count
				)
			: null,
		stars: [
			...pickStars(shown.filter((plugin) => plugin.sky < sky.reviewed)),
			...pickStars(reviewed)
		]
	};
}

/** The categories that plugins are in, by name. A new plugin can wait a night for one, which has no page. */
export const namedCategories = (
	ids: string[],
	names: Map<string, string>
): Array<{ id: string; name: string }> =>
	[...new Set(ids)]
		.flatMap((id) => (names.has(id) ? [{ id, name: names.get(id)! }] : []))
		.sort((a, b) => a.name.localeCompare(b.name));

/** The page of a plugin's category, or null while the plugin waits for one */
export const categoryPath = ({
	category,
	categoryName
}: {
	category?: string;
	categoryName?: string;
}): string | null => (category && categoryName ? `/categories/${category}` : null);

/**
 * `sky` is null when the view has no picture, and `found` holds the plugins that match a
 * search, best first.
 */
export function directoryPage(
	{ plugins: allPlugins, allCategories, subcategories, dataDate }: DirectoryPageData,
	{ page, category, subcategory, sortBy, sortDirection }: DirectoryView,
	sky: SkyData | null,
	found?: DirectoryPlugin[]
) {
	// Copied because the directory is shared between requests and sorting is in place
	let plugins = [...(found ?? allPlugins)];

	if (category) {
		plugins = plugins.filter((plugin) =>
			[plugin.category, ...(plugin.alsoIn ?? [])].includes(category)
		);
	}
	const choices = subcategories[category] ?? [];
	const chosen = choices.find(({ id }) => id === subcategory);
	if (chosen) plugins = plugins.filter((plugin) => plugin.subcategories?.includes(chosen.id));

	const picture = sky && pictureOf(sky, plugins, category);

	// Search results keep their order, best match first, unless a column was chosen
	if (sortBy) plugins.sort((a, b) => compareValues(a, b, sortBy, sortDirection));

	const start = (page - 1) * ITEMS_PER_PAGE;
	return {
		items: plugins.slice(start, start + ITEMS_PER_PAGE),
		total: plugins.length,
		currentPage: page,
		totalPages: Math.ceil(plugins.length / ITEMS_PER_PAGE),
		itemsPerPage: ITEMS_PER_PAGE,
		allCategories,
		/** Those of the chosen category */
		subcategories: choices,
		dataDate,
		picture
	};
}

export type DirectoryPage = ReturnType<typeof directoryPage>;
