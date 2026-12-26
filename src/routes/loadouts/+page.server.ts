import { loadLoadouts, loadVaults } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const load = (async ({ fetch }) => {
	const [shared, loadouts] = await Promise.all([loadVaults(fetch), loadLoadouts(fetch)]);
	return { shared, loadouts };
}) satisfies PageServerLoad;
