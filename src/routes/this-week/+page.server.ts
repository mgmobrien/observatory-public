import { error } from '@sveltejs/kit';
import { loadThisWeek } from '$lib/server/page-data';
import type { ThisWeek } from '$lib/this-week';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const load = (async ({ fetch }) => {
	const loadJson = async <T>(path: string): Promise<T> => {
		const response = await fetch(path);
		if (!response.ok) throw error(500, `Failed to load ${path}`);
		return response.json();
	};
	const [{ pluginCount }, summary, week] = await Promise.all([
		loadJson<{ pluginCount: number }>('/observatory/ecosystem-growth.json'),
		loadJson<ThisWeek>('/observatory/this-week.json'),
		loadThisWeek(fetch)
	]);
	return { pluginCount, summary, week };
}) satisfies PageServerLoad;
