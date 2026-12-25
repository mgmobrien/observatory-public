import { loadAwardMonth } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (({ params, fetch }) => loadAwardMonth(fetch, params.month)) satisfies PageServerLoad;
