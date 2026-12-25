import { loadAwardMonth, loadAwardMonths } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (async ({ fetch }) => {
	const [newest] = await loadAwardMonths(fetch);
	return loadAwardMonth(fetch, newest);
}) satisfies PageServerLoad;
