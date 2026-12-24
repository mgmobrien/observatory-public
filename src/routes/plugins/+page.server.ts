import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { listPlugins } from '$lib/server/plugin-list';

export const load = (async ({ fetch, url }) => {
	try {
		return await listPlugins(fetch, url.searchParams);
	} catch (err) {
		console.error('Error loading plugin directory data:', err);
		throw error(500, 'Failed to load plugin directory');
	}
}) satisfies PageServerLoad;
