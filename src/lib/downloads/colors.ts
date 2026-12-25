import type { Range } from './series';

/**
 * Line colors for light and dark backgrounds, in an order whose neighbors stay apart for
 * color-blind readers. Classes are written out so that Tailwind finds them.
 * `fill` is for the marks beside names, `area` for shapes in a chart,
 * and `ink` for words on such a shape.
 */
export const LINE_COLORS = [
	{ stroke: 'stroke-[#257de0] dark:stroke-[#338ced]', fill: 'bg-[#257de0] dark:bg-[#338ced]', area: 'fill-[#257de0] dark:fill-[#338ced]', border: 'border-[#257de0] dark:border-[#338ced]', ink: 'text-zinc-950' },
	{ stroke: 'stroke-[#f47230] dark:stroke-[#e76624]', fill: 'bg-[#f47230] dark:bg-[#e76624]', area: 'fill-[#f47230] dark:fill-[#e76624]', border: 'border-[#f47230] dark:border-[#e76624]', ink: 'text-zinc-950' },
	{ stroke: 'stroke-[#00b894] dark:stroke-[#00a888]', fill: 'bg-[#00b894] dark:bg-[#00a888]', area: 'fill-[#00b894] dark:fill-[#00a888]', border: 'border-[#00b894] dark:border-[#00a888]', ink: 'text-zinc-950' },
	{ stroke: 'stroke-[#f2a600] dark:stroke-[#d28e05]', fill: 'bg-[#f2a600] dark:bg-[#d28e05]', area: 'fill-[#f2a600] dark:fill-[#d28e05]', border: 'border-[#f2a600] dark:border-[#d28e05]', ink: 'text-zinc-950' },
	{ stroke: 'stroke-[#ee7fac] dark:stroke-[#e24d8b]', fill: 'bg-[#ee7fac] dark:bg-[#e24d8b]', area: 'fill-[#ee7fac] dark:fill-[#e24d8b]', border: 'border-[#ee7fac] dark:border-[#e24d8b]', ink: 'text-zinc-950' },
	{ stroke: 'stroke-[#008a17] dark:stroke-[#0aac23]', fill: 'bg-[#008a17] dark:bg-[#0aac23]', area: 'fill-[#008a17] dark:fill-[#0aac23]', border: 'border-[#008a17] dark:border-[#0aac23]', ink: 'text-white dark:text-zinc-950' },
	{ stroke: 'stroke-[#6a4ce2] dark:stroke-[#9887ef]', fill: 'bg-[#6a4ce2] dark:bg-[#9887ef]', area: 'fill-[#6a4ce2] dark:fill-[#9887ef]', border: 'border-[#6a4ce2] dark:border-[#9887ef]', ink: 'text-white dark:text-zinc-950' },
	{ stroke: 'stroke-[#ec4647] dark:stroke-[#eb6263]', fill: 'bg-[#ec4647] dark:bg-[#eb6263]', area: 'fill-[#ec4647] dark:fill-[#eb6263]', border: 'border-[#ec4647] dark:border-[#eb6263]', ink: 'text-zinc-950' }
] as const;

/** Lines on one chart. More than this can't be told apart. */
export const MAX_LINES = LINE_COLORS.length;

/**
 * Gives each plugin one color that it keeps in every range, and never the same color as another
 * plugin on the same chart. `groups` are the sets of plugins that appear together.
 */
export function assignColors(groups: string[][]): Map<string, number> {
	const colors = new Map<string, number>();
	for (const group of groups) {
		for (const id of group) {
			if (colors.has(id)) continue;
			const together = new Set(groups.filter((g) => g.includes(id)).flat());
			const taken = new Set([...together].map((other) => colors.get(other)));
			const takenHere = new Set(group.map((other) => colors.get(other)));
			const free = LINE_COLORS.findIndex((_, i) => !taken.has(i));
			colors.set(id, free >= 0 ? free : LINE_COLORS.findIndex((_, i) => !takenHere.has(i)));
		}
	}
	return colors;
}

/** Colors for plugins that a reader picked: the one it has among the leaders, or else a free one */
export function pickedColors(ids: string[], ofLeaders: Map<string, number>): Map<string, number> {
	const taken = new Set<number>();
	return new Map(
		ids.map((id) => {
			const own = ofLeaders.get(id);
			const color = own !== undefined && !taken.has(own) ? own : LINE_COLORS.findIndex((_, i) => !taken.has(i));
			taken.add(color);
			return [id, color];
		})
	);
}

/** Colors for the leaders, most useful range first so that it gets the clearest colors */
export const leaderColors = (leaders: Record<Range, string[]>) =>
	assignColors([leaders.year, leaders.month, leaders.quarter, leaders.week, leaders.all]);
