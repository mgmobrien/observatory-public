import { error } from '@sveltejs/kit';
import { loadSubcategory } from '$lib/server/page-data';
import { subcategoryMarkdown } from '$lib/subcategory-markdown';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch }) => {
	const data = await loadSubcategory(fetch, params.subcategoryId);
	if (data.category.id !== params.categoryId) {
		throw error(404, `${data.subcategory.name} is not in this category`);
	}
	return new Response(subcategoryMarkdown(data), {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
		}
	});
};
