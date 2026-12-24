import { error } from '@sveltejs/kit';
import { loadHome } from '$lib/server/page-data';
import type { ThisWeek } from '$lib/this-week';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

interface Growth {
	pluginCount: number;
}

export const load = (async ({ fetch }) => {
	const loadJson = async <T>(path: string): Promise<T> => {
		const response = await fetch(path);
		if (!response.ok) throw error(500, `Failed to load ${path}`);
		return response.json();
	};
	const [growth, week, home] = await Promise.all([
		loadJson<Growth>('/observatory/ecosystem-growth.json'),
		loadJson<ThisWeek>('/observatory/this-week.json'),
		loadHome(fetch)
	]);

	return {
		home,
		week,
		pluginCount: growth.pluginCount,
		// The first is all of them together
		categoryCount: home.categories.length - 1
	};
}) satisfies PageServerLoad;
