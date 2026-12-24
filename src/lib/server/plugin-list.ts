import { directoryPage, OPENING_VIEW } from '$lib/directory-page';
import { loadDirectory, loadDirectoryOpening, loadSky } from './page-data';
import { searchPlugins } from './search';

/** What changes the view. Other parameters, such as a campaign name, leave it as it opens. */
const CHOICES = ['page', 'search', 'category', 'subcategory', 'sort', 'direction'];

/** One page of the plugin list, with the filters, search and order that `filters` asks for */
export async function listPlugins(fetch: typeof globalThis.fetch, filters: URLSearchParams) {
	const choice = (name: string) => filters.get(name) || '';
	if (!CHOICES.some(choice)) {
		return { ...(await loadDirectoryOpening(fetch)), matchKind: undefined };
	}

	const search = choice('search');
	const found = search.trim() ? await searchPlugins(fetch, search) : undefined;
	const view = {
		page: Number(choice('page')) || OPENING_VIEW.page,
		category: choice('category'),
		subcategory: choice('subcategory'),
		sortBy: choice('sort') || (found ? '' : OPENING_VIEW.sortBy),
		sortDirection: choice('direction') || OPENING_VIEW.sortDirection
	};
	const [directory, sky] = await Promise.all([
		loadDirectory(fetch),
		// Someone who searches wants the results, so the picture is only there without words
		found ? null : loadSky(fetch)
	]);
	return {
		...directoryPage(directory, view, sky, found?.plugins),
		matchKind: found?.kind
	};
}
