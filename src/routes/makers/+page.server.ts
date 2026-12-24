import { hasEveryWord, normalize, searchWords } from '$lib/search/words';
import { loadMakers } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

const SHOWN = 100;
const MAX_QUERY_LENGTH = 100;

export const load = (async ({ fetch, url }) => {
	const { makers, tiles, typical, dataDate } = await loadMakers(fetch);
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH);
	const words = searchWords(query);
	const several = makers.filter(({ place }) => place);
	// A search also finds makers of one plugin who have a page
	const found = words.length
		? makers.filter(({ name, login }) => hasEveryWord(normalize(`${name} ${login}`), words))
		: several;
	return {
		dataDate,
		tiles,
		typical,
		query,
		total: several.length,
		found: found.length,
		makers: found.slice(0, SHOWN)
	};
}) satisfies PageServerLoad;
