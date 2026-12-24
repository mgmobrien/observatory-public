import { ordinal } from '$lib/plugin-opening';
import { makerHeadline, makerNote, makerOpening } from '$lib/makers';
import { loadCategoryLeaders, loadMaker } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, fetch }) => {
	const maker = await loadMaker(fetch, params.login);
	const category = maker.compare?.category;
	const leaders = category && (await loadCategoryLeaders(fetch))[category.id];
	return {
		maker,
		// The longer totals come from the category's own file when someone picks a longer period
		category: leaders && { ...category, plugins: leaders.plugins, totals: leaders.totals },
		opening: makerOpening(maker),
		headline: makerHeadline(maker),
		note: makerNote(maker),
		// Further down, a place says little
		place: maker.rank && maker.rank.rank <= 100 ? ordinal(maker.rank.rank) : undefined
	};
}) satisfies PageServerLoad;
