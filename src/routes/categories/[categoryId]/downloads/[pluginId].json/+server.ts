import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { loadDates, loadPlugin } from '$lib/server/page-data';
import { decodeDownloads } from '$lib/utils/plugin-history';

/** One plugin's download history, for adding it to the category chart. */
export const GET: RequestHandler = async ({ params, fetch }) => {
	const { categoryId, pluginId } = params;

	const [{ metadata, history }, dates] = await Promise.all([
		loadPlugin(fetch, pluginId),
		loadDates()
	]);
	if (!history || ![metadata.category, ...(metadata.alsoIn ?? [])].includes(categoryId)) {
		throw error(404, `Plugin not found in ${categoryId}: ${pluginId}`);
	}

	return json(decodeDownloads(dates, history), {
		headers: { 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' }
	});
};
