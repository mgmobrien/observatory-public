import { openAtChart } from '$lib/server/chart-link';
import type { RequestHandler } from './$types';

/** Needs a route of its own, because /categories/chart/map would otherwise be a subcategory */
export const GET: RequestHandler = (event) => openAtChart(event, '/categories', event.params.chart);
