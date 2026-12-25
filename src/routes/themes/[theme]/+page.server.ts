import { loadTheme } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (({ fetch, params }) => loadTheme(fetch, params.theme)) satisfies PageServerLoad;
