import fs from 'node:fs';
import type { CategoriesPageData, CategoryPageData } from '$lib/page-data';
import { PAGE_DATA_PATH } from '$lib/page-data';
import { loadCategory } from '$lib/server/page-data';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const entries: EntryGenerator = () => {
	const file = fs.readFileSync(`static${PAGE_DATA_PATH}/categories.json`, 'utf-8');
	return (JSON.parse(file) as CategoriesPageData).categories.map(({ id }) => ({ categoryId: id }));
};

// The page opens with the top plugins only. The remaining rows and their histories are fetched
// when someone asks for them.
export const load = (({ params, fetch }) =>
	loadCategory<CategoryPageData>(fetch, 'categories', params.categoryId)) satisfies PageServerLoad;
