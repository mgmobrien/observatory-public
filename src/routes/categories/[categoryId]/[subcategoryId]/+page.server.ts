import fs from 'node:fs';
import { error } from '@sveltejs/kit';
import { PAGE_DATA_PATH } from '$lib/page-data';
import { subcategoryGuide, subcategoryTitle } from '$lib/search-words';
import { loadSubcategory } from '$lib/server/page-data';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const entries: EntryGenerator = () => {
	const file = fs.readFileSync(`static${PAGE_DATA_PATH}/subcategories.json`, 'utf-8');
	return (JSON.parse(file) as Array<{ category: string; id: string }>).map(({ category, id }) => ({
		categoryId: category,
		subcategoryId: id
	}));
};

export const load = (async ({ params, fetch }) => {
	const data = await loadSubcategory(fetch, params.subcategoryId);
	if (data.category.id !== params.categoryId) {
		throw error(404, `${data.subcategory.name} is not in this category`);
	}
	const guide = subcategoryGuide(data.subcategory.id);
	// Picked here, so that no visitor has to load the words of all the others
	return {
		...data,
		title: subcategoryTitle(data.subcategory),
		guide: guide && { slug: guide.slug, title: guide.title }
	};
}) satisfies PageServerLoad;
