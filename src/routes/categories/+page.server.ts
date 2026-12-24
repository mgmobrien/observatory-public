import type { CategoriesPageData } from '$lib/page-data';
import { loadCategories, loadSubcategories } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

/** Named on each category's card */
const NAMED_SUBCATEGORIES = 3;

export const load = (async ({ fetch }) => {
	const [metrics, subcategories] = await Promise.all([
		loadCategories<CategoriesPageData>(fetch),
		loadSubcategories(fetch)
	]);
	const largestIn = (category: string) => {
		const inside = subcategories
			.filter((one) => one.category === category)
			.sort((a, b) => b.week - a.week);
		return {
			named: inside.slice(0, NAMED_SUBCATEGORIES).map(({ id, name }) => ({ id, name, category })),
			more: Math.max(0, inside.length - NAMED_SUBCATEGORIES)
		};
	};
	return {
		metrics,
		subcategories: Object.fromEntries(metrics.categories.map(({ id }) => [id, largestIn(id)]))
	};
}) satisfies PageServerLoad;
