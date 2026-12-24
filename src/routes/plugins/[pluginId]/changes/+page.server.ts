import { isHttpError, redirect } from '@sveltejs/kit';
import { loadChanges, loadPlugin, redirectNameOr404 } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, fetch, url }) => {
	const { pluginId } = params;
	const changes = await loadChanges(fetch, pluginId);
	if (changes) return changes;
	// Temporary, because the maker may write notes for a later version
	await loadPlugin(fetch, pluginId).catch((err) => {
		if (isHttpError(err, 404)) return redirectNameOr404(fetch, pluginId, '/changes', url.search);
		throw err;
	});
	redirect(307, `/plugins/${encodeURIComponent(pluginId)}`);
}) satisfies PageServerLoad;
