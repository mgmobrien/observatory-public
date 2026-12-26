import { searchWords } from '$lib/search/words';
import { loadUnlisted } from '$lib/server/page-data';
import { SORTS, charted, findUnlisted, type Sort } from '$lib/unlisted';
import type { PageServerLoad } from './$types';

const SHOWN = 30;
const MAX_QUERY_LENGTH = 100;

export const load = (async ({ fetch, url }) => {
	const data = await loadUnlisted(fetch);
	const { plugins, checkedAt, looked, categories } = data;
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH);
	const asked = url.searchParams.get('sort') ?? '';
	const sort: Sort = Object.hasOwn(SORTS, asked) ? (asked as Sort) : 'stars';
	const picked = categories.find(({ id }) => id === url.searchParams.get('category'));
	const found = findUnlisted(plugins, { words: searchWords(query), sort, category: picked?.id });
	return {
		query,
		sort,
		checkedAt,
		looked,
		categories,
		category: picked && { id: picked.id, name: picked.name },
		total: plugins.length,
		betas: plugins.filter(({ beta }) => beta).length,
		withBrat: plugins.filter(({ brat }) => brat).length,
		dots: charted(data).map(({ repo, name, stars, released, beta }) => ({ repo, name, stars, released, beta })),
		found: found.length,
		plugins: url.searchParams.has('all') ? found : found.slice(0, SHOWN)
	};
}) satisfies PageServerLoad;
