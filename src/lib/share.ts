/**
 * Links to a single chart, such as /plugins/dataview/chart/compare.
 *
 * A chart needs an address of its own because the part of an address after "#" never reaches the
 * server, so a chat app could only ever show the picture of the whole page. The address serves the
 * same page with the chart's own title and picture, and the page then scrolls to the chart.
 * src/routes/[...page]/chart/[chart] serves it and src/lib/cards draws the pictures.
 */

export const SITE = 'https://observatory.md';

/** Pages with charts that can be shared, and the names of those charts */
const CHARTS: Array<[page: RegExp, charts: string[]]> = [
	[/^\/$/, ['explorer', 'use']],
	[/^\/this-week$/, ['movers', 'places', 'newest', 'trends']],
	[/^\/leaders$/, ['trends', 'replay']],
	[/^\/plugins$/, ['sky']],
	[/^\/categories$/, ['map', 'growth']],
	[/^\/makers$/, ['map']],
	[/^\/unlisted$/, ['kinds', 'stars']],
	[/^\/new$/, ['newcomers', 'spread', 'kinds', 'weeks']],
	[/^\/updates$/, ['waves']],
	[/^\/departed$/, ['months']],
	[/^\/themes$/, ['colors']],
	[/^\/boom$/, ['projects', 'ai', 'queue', 'kit']],
	[/^\/guides\/falling-downloads$/, ['weeks', 'seasons']],
	[/^\/plugins\/[^/]+$/, ['downloads', 'versions', 'compare', 'together', 'map', 'maker']],
	[/^\/makers\/[^/]+$/, ['timeline', 'compare']],
	[/^\/categories\/[^/]+$/, ['trends', 'apart', 'replay']],
	[/^\/categories\/[^/]+\/[^/]+$/, ['bands', 'apart']]
];

/**
 * What the reader chose on the chart, which the address of the page, a link, its picture and an
 * embed all keep. `with` lists what was put on the chart and `hide` what was switched off in its key.
 * `at` is a place in the chart: a date, a version or the part that is shown larger.
 */
const CHOICES = ['view', 'measure', 'period', 'category', 'with', 'hide', 'at'] as const;
export type ShareChoice = Partial<Record<(typeof CHOICES)[number], string>>;
/** These can hold ids and versions, and several of them */
const LISTS: readonly string[] = ['with', 'hide', 'at'];

export const chartsOn = (page: string): string[] => CHARTS.find(([pattern]) => pattern.test(page))?.[1] ?? [];

/** Only the parameters a chart can have, in one order, so that equal pictures have equal addresses */
export function readChoice(params: URLSearchParams): ShareChoice {
	return Object.fromEntries(
		CHOICES.flatMap((name) => {
			const value = params.get(name);
			return value && (LISTS.includes(name) ? /^[\w.,-]{1,300}$/ : /^[a-z0-9-]{1,60}$/).test(value) ? [[name, value]] : [];
		})
	);
}

function query(choice: ShareChoice, version?: string): string {
	const params = new URLSearchParams(CHOICES.flatMap((name) => (choice[name] ? [[name, choice[name]!]] : [])));
	if (version) params.set('v', version);
	// A comma is allowed in an address, and people see this one
	return params.size ? `?${params.toString().replaceAll('%2C', ',')}` : '';
}

/** Splits the address of a chart into its page and the chart, or returns null for any other address */
export function readChartPath(path: string): { page: string; chart: string } | null {
	const [, page, chart] = /^(.*)\/chart\/([a-z-]+)$/.exec(path) ?? [];
	if (!chart || !chartsOn(page || '/').includes(chart)) return null;
	return { page: page || '/', chart };
}

/** The address of the page itself, whether or not a link to one of its charts led to it */
export const pagePath = (path: string): string => readChartPath(path)?.page ?? path;

/** Links to a chart load the page anew, because only the server knows these addresses */
export const isChartPath = (path: string): boolean => readChartPath(path) !== null;

export const chartPath = (page: string, chart: string, choice: ShareChoice = {}): string =>
	`${page === '/' ? '' : page}/chart/${chart}${query(choice)}`;

/** The picture for a page or one of its charts. `version` changes with every release, so that chat apps fetch it again. */
export const picturePath = (page: string, chart?: string, choice: ShareChoice = {}, version?: string): string =>
	`/og${page === '/' ? '/home' : page}${chart ? `/chart/${chart}` : ''}.png${query(choice, version)}`;

/**
 * What a link to this chart asks for, or null when the page was not opened through one. Call it in
 * the browser only, once the page is there: pages that are built ahead of time are the same file for
 * every link.
 */
export function askedOf(chart: string): ShareChoice | null {
	return readChartPath(location.pathname)?.chart === chart ? readChoice(new URLSearchParams(location.search)) : null;
}

/** What was switched off in a key, as an address says it and back */
export const listHidden = (hidden: Iterable<string>): string | undefined => [...hidden].join(',') || undefined;
export const readHidden = (choice: ShareChoice | null | undefined): Set<string> =>
	new Set(choice?.hide?.split(',').filter(Boolean));

/** The plugins put on a comparison, by the place that gives each its color. An empty place stays empty. */
export function readPlaces(asked: string, own: string, most: number): string[] {
	const ids = asked.split(',').filter((id) => id !== own);
	return ids.map((id, i) => (ids.indexOf(id) === i ? id : '')).slice(0, most);
}

/** The value a link asked for, if the chart has it */
export const pickFrom = <T extends string>(all: readonly T[], asked: string | undefined): T | undefined =>
	all.find((one) => one === asked);
