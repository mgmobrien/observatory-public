/** Where a plugin stands in a ranking, and who is next to it. Imports are relative for the build script. */

export interface Place {
	id: string;
	name: string;
	value: number;
	rank: number;
}

const SHOWN = 3;
/** How far back `movedSince` looks */
export const MOVE_DAYS = 28;

/** How many other plugins share each number */
export function countTies(ranked: Place[]): Map<number, number> {
	const ties = new Map<number, number>();
	for (const { value } of ranked) ties.set(value, (ties.get(value) ?? -1) + 1);
	return ties;
}

/**
 * The plugin at `index` with the nearest one above and below it. Small plugins often share their
 * number with many others, and those are skipped, since three equal numbers say nothing. The first
 * and the last get two on the same side.
 */
export function placesAround(ranked: Place[], index: number): Place[] {
	const own = ranked[index];
	const walk = (step: number) => {
		const found: Place[] = [];
		for (let i = index + step; ranked[i] && found.length < SHOWN - 1; i += step) {
			if (ranked[i].value !== (found.at(-1) ?? own).value) found.push(ranked[i]);
		}
		return found;
	};
	const [above, below] = [walk(-1), walk(1)];
	const places = [...above.slice(0, below.length ? 1 : 2).reverse(), own];
	return [...places, ...below.slice(0, SHOWN - places.length)].map(({ id, name, value, rank }) => ({
		id,
		name,
		value,
		rank
	}));
}

/**
 * Places that each plugin gained, or lost when negative. Only plugins with a total on both days get
 * a number, but one that arrived in between still counts for those it passed.
 */
export function movedSince(
	plugins: Array<{ id: string; before: number | null; now: number }>
): Map<string, number> {
	const rising = (totals: number[]) => totals.sort((a, b) => a - b);
	const before = rising(plugins.flatMap(({ before }) => before ?? []));
	const now = rising(plugins.map(({ now }) => now));
	return new Map(
		plugins.flatMap((plugin) =>
			plugin.before === null
				? []
				: [[plugin.id, countAbove(before, plugin.before) - countAbove(now, plugin.now)] as const]
		)
	);
}

/** How many values in rising order are larger than `value` */
function countAbove(rising: number[], value: number): number {
	let low = 0;
	let high = rising.length;
	while (low < high) {
		const middle = (low + high) >> 1;
		if (rising[middle] > value) high = middle;
		else low = middle + 1;
	}
	return rising.length - low;
}
