import { loadFollowingExample } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const load = (async ({ fetch }) => ({
	example: await loadFollowingExample(fetch)
})) satisfies PageServerLoad;
