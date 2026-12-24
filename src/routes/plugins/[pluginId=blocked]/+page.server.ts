import { redirect } from '@sveltejs/kit';
import { blockedPlugins } from '$lib/blocked-plugins';
import { loadBlocked } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, fetch }) => {
	const id = params.pluginId;
	const { notice, page } = blockedPlugins.get(id)!;
	if (page) redirect(307, `/plugins/${page}`);

	const plugins = await loadBlocked(fetch);
	return {
		id,
		notice,
		facts: plugins[id],
		earlier: [...blockedPlugins]
			.filter(([, blocked]) => blocked.page === id)
			.flatMap(([earlierId]) => plugins[earlierId] ?? [])
			.sort((a, b) => a.firstListed.localeCompare(b.firstListed))
	};
}) satisfies PageServerLoad;
