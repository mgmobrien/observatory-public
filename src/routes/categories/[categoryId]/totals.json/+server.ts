import { error, json } from '@sveltejs/kit';
import { loadCategoryLeaders } from '$lib/server/page-data';
import type { RequestHandler } from './$types';

/** Downloads of the whole category over time, for the shares on a plugin's page. */
export const GET: RequestHandler = async ({ params, fetch }) => {
	const leaders = await loadCategoryLeaders(fetch);
	if (!Object.hasOwn(leaders, params.categoryId))
		throw error(404, `Category not found: ${params.categoryId}`);
	return json(leaders[params.categoryId].longTotals, {
		headers: { 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' }
	});
};
