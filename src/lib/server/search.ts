import type { DirectoryPlugin } from '$lib/page-data';
import { createSearch } from '$lib/search';
import { foundSomething, MAX_QUERY_LENGTH, type SearchResponse } from '$lib/search/api';
import { hasEveryWord, normalize, searchWords } from '$lib/search/words';
import { blockedPlugins, shortNotice } from '$lib/blocked-plugins';
import { addJobMatches } from './jobs';
import { loadBlocked, loadDeparted, loadDirectory } from './page-data';

const PLUGIN_LIMIT = 10;
const CATEGORY_LIMIT = 5;
const SUBCATEGORY_LIMIT = 4;
const DEPARTED_LIMIT = 5;

let search: ReturnType<typeof createSearch<DirectoryPlugin>> | undefined;

/**
 * Searches every plugin, by its own words and by the jobs it does. The word list is built once per
 * server instance, as the directory is.
 */
export async function searchPlugins(fetch: typeof globalThis.fetch, query: string) {
	const { plugins } = await loadDirectory(fetch);
	search ??= createSearch(plugins);
	const text = query.slice(0, MAX_QUERY_LENGTH);
	return addJobMatches(text, search(text), plugins);
}

/** Everything the search box shows for a search */
export async function answerSearch(
	fetch: typeof globalThis.fetch,
	query: string
): Promise<SearchResponse> {
	const [
		{ plugins: allPlugins, allCategories, subcategories },
		{ kind, sure, plugins },
		allDeparted,
		blocked
	] = await Promise.all([
		loadDirectory(fetch),
		searchPlugins(fetch, query),
		loadDeparted(fetch),
		loadBlocked(fetch)
	]);

	const words = searchWords(query);
	const isMatch = ({ name }: { name: string }) =>
		words.length > 0 && hasEveryWord(normalize(name), words);
	const categories = allCategories.filter(isMatch);
	// Only for someone who asks for it by name: a single word of a longer name isn't enough
	const isNamed = ({ name }: { name: string }) =>
		isMatch({ name }) && words.length >= Math.min(2, searchWords(name).length);

	const response = {
		kind,
		sure,
		total: plugins.length,
		plugins: plugins.slice(0, PLUGIN_LIMIT).map(({ id, name, author, listedAuthor, description }) => ({
			id,
			name,
			author,
			listedAuthor,
			description
		})),
		departed: allDeparted
			.filter(isMatch)
			.slice(0, DEPARTED_LIMIT)
			.map(({ id, name, lastListed }) => ({ id, name, lastListed })),
		blocked: Object.entries(blocked)
			.filter(([id, plugin]) => !blockedPlugins.get(id)?.page && isNamed(plugin))
			.map(([id, { name }]) => ({ id, name, notice: shortNotice(id) })),
		categories: categories.slice(0, CATEGORY_LIMIT).map(({ id, name }) => ({
			id,
			name,
			pluginCount: allPlugins.filter(({ category, alsoIn = [] }) =>
				[category, ...alsoIn].includes(id)
			).length
		})),
		subcategories: Object.entries(subcategories)
			.flatMap(([category, list]) =>
				list
					.filter(isMatch)
					.map(({ id, name, count }) => ({ id, name, category, pluginCount: count }))
			)
			.sort((a, b) => b.pluginCount - a.pluginCount)
			.slice(0, SUBCATEGORY_LIMIT)
	};
	return { ...response, found: foundSomething(response) };
}
