/**
 * Compares a plugin's total downloads with what other plugins had at the same age.
 *
 * Each plugin is compared with the 500 that joined Obsidian's list just before it, so all of them
 * have reached its age and met a similar crowd of Obsidian users. The first hundred plugins have
 * too few before them, so they are compared with each other, up to the age the youngest has reached.
 *
 * Left out, because their age or their downloads at that age are unknown:
 *
 * - plugins first counted long after they joined the list
 * - plugins that already had many downloads at our first count
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { toDay } from './downloads/series';
import { withKept, type DownloadPoint } from './utils/plugin-history';

const NEIGHBORS = 500;
const EARLY = 100;
/** Before this many days, the numbers say more about launch day than about the plugin */
const MIN_AGE = 14;
const MAX_LATE_DAYS = 14;
const MAX_FIRST_TOTAL = 1000;

export interface SameAge {
	/** How many plugins it is compared with */
	plugins: number;
	/** Those with fewer downloads at the same age */
	fewer: number;
}

export interface AgedPlugin {
	id: string;
	/** The day the plugin joined Obsidian's list, if known */
	listed?: string;
	points: DownloadPoint[];
}

/** The last known total on each day since the first count */
function fillTotals(points: DownloadPoint[]): Float64Array {
	const first = toDay(points[0].date);
	const totals = new Float64Array(toDay(points[points.length - 1].date) - first + 1);
	points.forEach((point, i) => {
		const next = i + 1 < points.length ? toDay(points[i + 1].date) - first : totals.length;
		totals.fill(withKept(point), toDay(point.date) - first, next);
	});
	return totals;
}

const ageIsKnown = ({ listed, points }: AgedPlugin) =>
	points.length > 0 &&
	points[0].count < MAX_FIRST_TOTAL &&
	(!listed || toDay(points[0].date) - toDay(listed) <= MAX_LATE_DAYS);

/** `plugins` are all plugins in Obsidian's list */
export function compareAtSameAge(plugins: AgedPlugin[]): Map<string, SameAge> {
	const known = plugins
		.filter(ageIsKnown)
		.map(({ id, points }) => ({ id, start: points[0].date, totals: fillTotals(points) }))
		.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
	const result = new Map<string, SameAge>();
	if (known.length <= EARLY) return result;

	const firstHundred = known.slice(0, EARLY + 1);
	const sharedAge = Math.min(...firstHundred.map(({ totals }) => totals.length - 1));

	known.forEach(({ id, totals }, index) => {
		const early = index < EARLY;
		const age = early ? sharedAge : totals.length - 1;
		if (age < MIN_AGE) return;
		const others = early
			? firstHundred.filter((plugin) => plugin.id !== id)
			: known.slice(Math.max(0, index - NEIGHBORS), index);

		let fewer = 0;
		for (const other of others) {
			// A plugin that is missing from the newest counts keeps its last total
			if (other.totals[Math.min(age, other.totals.length - 1)] < totals[age]) fewer++;
		}
		result.set(id, { plugins: others.length, fewer });
	});
	return result;
}
