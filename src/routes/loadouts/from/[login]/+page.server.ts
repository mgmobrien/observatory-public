import { isHttpError, redirect } from '@sveltejs/kit';
import saved from '$lib/data/observatory-derived/visitor-loadouts.json';
import { loadLoadout } from '$lib/server/page-data';
import { readLoadouts } from '$lib/visitor-loadouts';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, except for the addresses without a loadout
export const prerender = 'auto';

export const entries: EntryGenerator = () => readLoadouts(saved).map(({ who }) => ({ login: who.toLowerCase() }));

export const load = (async ({ fetch, params }) => {
	try {
		return { loadout: await loadLoadout(fetch, params.login) };
	} catch (err) {
		// Not here yet, taken off, or under another name now
		if (isHttpError(err, 404)) throw redirect(307, '/loadouts');
		throw err;
	}
}) satisfies PageServerLoad;
