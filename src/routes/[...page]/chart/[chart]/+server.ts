import { openAtChart } from '$lib/server/chart-link';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) => openAtChart(event, `/${event.params.page}`, event.params.chart);
