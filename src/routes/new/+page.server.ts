import { error } from '@sveltejs/kit';
import { loadNew } from '$lib/server/page-data';
import type { ThisWeek } from '$lib/this-week';
import type { PageServerLoad } from './$types';

export const load = (async ({ fetch, url }) => {
	const [data, response] = await Promise.all([
		loadNew(fetch),
		fetch('/observatory/this-week.json')
	]);
	if (!response.ok) throw error(500, 'Failed to load this week');
	const { start, end, weeks }: ThisWeek = await response.json();
	// Picking a category keeps the address, so "new in Gaming" can be bookmarked
	const category = data.categories.find(({ id }) => id === url.searchParams.get('category'));
	return {
		...data,
		category: category && { id: category.id, name: category.name },
		start,
		week: { weeks, end },
		added: weeks[weeks.length - 1].added
	};
}) satisfies PageServerLoad;
