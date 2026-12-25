import { error } from '@sveltejs/kit';
import { loadThemes } from '$lib/server/page-data';
import { families, IN_CHART } from '$lib/themes';
import type { EntryGenerator, PageServerLoad } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => families.map(({ id }) => ({ color: id }));

export const load = (async ({ fetch, params }) => {
	const family = families.find(({ id }) => id === params.color);
	if (!family) throw error(404, `No such color: ${params.color}`);
	const { themes, ...facts } = await loadThemes(fetch, 'all-themes');
	return {
		...facts,
		family,
		// The chart keeps the other colors, dimmed
		themes: themes.filter((theme) => theme.rank <= IN_CHART || theme.family === family.id)
	};
}) satisfies PageServerLoad;
