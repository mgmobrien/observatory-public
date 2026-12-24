import type { Plugin } from '../types';
import type { FilterConfig } from '../types/filterConfig';
import { hasEveryWord, normalize, searchWords } from '$lib/search/words';

interface IndexedPlugin extends Plugin {
	searchText: string;
}

let pluginIndex: IndexedPlugin[] | null = null;
let lastPluginIds: Set<string> = new Set();

function createSearchText(plugin: Plugin): string {
	return normalize(
		[
			plugin.name,
			plugin.description,
			plugin.author,
			plugin.category,
			plugin.categoryName,
			...(plugin.tags || [])
		]
			.filter(Boolean)
			.join(' ')
	);
}

export function initializeIndex(plugins: Plugin[]) {
	const currentIds = new Set(plugins.map((p) => p.id));
	const haveSamePlugins =
		currentIds.size === lastPluginIds.size && [...currentIds].every((id) => lastPluginIds.has(id));

	if (pluginIndex && haveSamePlugins) return pluginIndex;

	lastPluginIds = currentIds;

	pluginIndex = plugins.map((plugin) => ({
		...plugin,
		searchText: createSearchText(plugin)
	}));

	return pluginIndex;
}

export function filterPlugins(plugins: Plugin[], filters: FilterConfig | undefined): Plugin[] {
	if (!filters) return plugins;

	const indexed = initializeIndex(plugins);

	return indexed.filter(
		(plugin) =>
			matchesSearch(plugin, filters.search) &&
			matchesCategory(plugin, filters.category) &&
			matchesTags(plugin, filters.tags) &&
			matchesDateRange(plugin, filters.startDate, filters.endDate)
	);
}

function matchesSearch(plugin: IndexedPlugin, search: string | undefined): boolean {
	if (!search) return true;
	return hasEveryWord(plugin.searchText, searchWords(search));
}

function matchesCategory(plugin: Plugin, category: string | undefined): boolean {
	if (!category) return true;
	return plugin.category === category;
}

function matchesTags(plugin: Plugin, tags: string[] = []): boolean {
	if (!tags.length) return true;
	return tags.every((tag) => plugin.tags?.includes(tag));
}

function matchesDateRange(plugin: Plugin, startDate?: string, endDate?: string): boolean {
	if (!startDate && !endDate) return true;

	const pluginDate = plugin.birthdate ? new Date(plugin.birthdate) : null;
	if (!pluginDate) return false;

	if (startDate && pluginDate < new Date(startDate)) return false;
	if (endDate && pluginDate > new Date(endDate)) return false;

	return true;
}

// Memoized search for performance
export const memoizedSearch = (() => {
	const cache = new Map<string, Plugin[]>();
	const MAX_CACHE_SIZE = 100;

	return (plugins: Plugin[], filters: FilterConfig) => {
		const cacheKey = JSON.stringify(filters);

		if (cache.has(cacheKey)) {
			const result = cache.get(cacheKey);
			if (result) return result;
		}

		const results = filterPlugins(plugins, filters);

		if (cache.size >= MAX_CACHE_SIZE) {
			const firstKey = cache.keys().next().value;
			if (firstKey) {
				cache.delete(firstKey);
			}
		}

		cache.set(cacheKey, results);
		return results;
	};
})();
