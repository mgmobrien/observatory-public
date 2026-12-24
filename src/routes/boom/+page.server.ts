import { loadBoom } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const load = (async ({ fetch }) => ({
	boom: await loadBoom(fetch)
})) satisfies PageServerLoad;
