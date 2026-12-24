import { toDate, toDay } from './series';

/** Leads to a week in the main chart of a plugin page, which DownloadsChart.svelte reads */
const PREFIX = '#downloads-';

/** `ago` counts weeks back from the one that ends on `end` */
export const weekLink = (end: string, ago: number) => `${PREFIX}${toDate(toDay(end) - 7 * ago)}`;

/** The date in an address that `weekLink` made, or null */
export function readWeekLink(hash: string): string | null {
	const date = hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : '';
	return /^\d{4}-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : null;
}
