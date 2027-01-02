import { error } from '@sveltejs/kit';
import type { GrowthWeeks } from '$lib/category-growth';
import { guides } from '$lib/guides/guides';
import { categoryRows, currentNote, LIVE_GUIDE, type LiveNote } from '$lib/guides/live';
import liveNotes from '$lib/guides/live-notes.json';
import { readShortText } from '$lib/guides/short-text';
import { PAGE_DATA_PATH, type CategoriesPageData } from '$lib/page-data';
import { loadCategories, loadDeparted, loadDirectory } from '$lib/server/page-data';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, so nobody waits for the server, and the numbers are new every night
export const prerender = true;

const texts = import.meta.glob<string>('/src/lib/guides/short/*.md', {
	query: '?raw',
	import: 'default'
});

export const entries: EntryGenerator = () =>
	guides.filter(({ short }) => short).map(({ slug }) => ({ slug }));

export const load = (async ({ fetch, params: { slug } }) => {
	const text = texts[`/src/lib/guides/short/${slug}.md`];
	if (!text) throw error(404, 'No such guide');

	const [{ plugins }, departed] = await Promise.all([loadDirectory(fetch), loadDeparted(fetch)]);
	const names = new Map([...departed, ...plugins].map(({ id, name }) => [id, name]));
	const written = readShortText(await text(), (id) => names.get(id) ?? id);
	if (slug !== LIVE_GUIDE) return { slug, ...written, live: null };

	const [{ growth }, weeks] = await Promise.all([
		loadCategories<CategoriesPageData>(fetch),
		fetch(`${PAGE_DATA_PATH}/periods/category-growth.json`).then(
			(response) => response.json() as Promise<GrowthWeeks>
		)
	]);
	const rows = categoryRows(growth, weeks);
	const note = currentNote((liveNotes as Record<string, LiveNote>)[slug], rows, growth.end);
	return { slug, ...written, live: { end: growth.end, rows, note } };
}) satisfies PageServerLoad;
