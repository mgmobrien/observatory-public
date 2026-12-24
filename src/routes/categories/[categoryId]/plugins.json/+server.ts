import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { CategoryPlugin } from '$lib/components/observatory/CategoryPluginsTable/types';
import { loadCategory } from '$lib/server/page-data';

/** Every plugin in the category, for the full table. */
export const GET: RequestHandler = async ({ params, fetch }) => {
	const plugins = await loadCategory<CategoryPlugin[]>(
		fetch,
		'category-plugins',
		params.categoryId
	);

	return json(plugins, {
		headers: { 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' }
	});
};
