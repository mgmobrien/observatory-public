import { formatCount } from './axis';
import type { Comparison, Period } from './series';

/**
 * The one color scale for changes. Each step begins at the change given, up or down, and the last
 * one stands for everything beyond it. See `changeReach` for longer periods.
 */
export const CHANGE_STEPS = [
	{
		from: 0,
		up: 'bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100',
		down: 'bg-orange-100 text-orange-950 dark:bg-orange-950 dark:text-orange-100'
	},
	{
		from: 0.05,
		up: 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-50',
		down: 'bg-orange-200 text-orange-950 dark:bg-orange-900 dark:text-orange-50'
	},
	{
		from: 0.15,
		up: 'bg-emerald-400 text-emerald-950 dark:bg-emerald-800 dark:text-white',
		down: 'bg-orange-400 text-orange-950 dark:bg-orange-800 dark:text-white'
	},
	{ from: 0.3, up: 'bg-emerald-700 text-white', down: 'bg-orange-700 text-white' }
];
/**
 * How many times as large a change has to be for the same color. Over three months and longer most
 * plugins change by more than 30%, which would give every tile the strongest color.
 */
export const changeReach = (period: Period) => (period === 'week' || period === 'month' ? 1 : 3);
export const NO_CHANGE = 'bg-zinc-200 text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100';

/** Colors of a tile by its change on the period before, where 0.1 is 10% more. Gray is unknown or no change. */
export function changeTone(change: number | null, period: Period = 'week'): string {
	if (change === null || Math.round(change * 100) === 0) return NO_CHANGE;
	// Rounded like the percentage on the tile, so that equal numbers have equal colors
	const size = Math.abs(Math.round(change * 100)) / 100 / changeReach(period);
	const step = CHANGE_STEPS.findLast(({ from }) => size >= from)!;
	return change > 0 ? step.up : step.down;
}

export function percentText(change: number): string {
	const percent = Math.round(change * 100);
	if (percent > 999) return `${formatCount(Math.round(change + 1))} times`;
	if (percent === 0) return '0%';
	return `${percent < 0 ? '−' : '+'}${formatCount(Math.abs(percent))}%`;
}

/** The change as a share of the period before, where 0.1 is 10% more. null when there is nothing to compare with. */
export function changeOf(compared: Comparison | null): number | null {
	if (!compared) return null;
	if (!compared.previous) return compared.value ? null : 0;
	return compared.value / compared.previous - 1;
}

export const dayCount = (days: number) => `${formatCount(days)} day${days === 1 ? '' : 's'}`;

/**
 * "down 13% from 68,897", or only "down 3%" when the sums of the two periods hold days that can't be
 * compared. `sayDays` adds how many of those days there are.
 */
export function compareText(compared: Comparison | null, sayDays = true): string | null {
	const change = changeOf(compared);
	if (!compared || change === null) return null;
	const percent = Math.round(change * 100);
	const { previous, skipped } = compared;
	const direction = change > 0 ? 'up' : 'down';
	const size =
		percent > 999
			? `up ${formatCount(Math.round(change + 1))} times`
			: percent === 0
				? 'about the same'
				: `${direction} ${formatCount(Math.abs(percent))}%`;
	if (skipped) return sayDays ? `${size}, leaving out ${dayCount(skipped)}` : size;
	return percent === 0 ? size : `${size} from ${formatCount(previous)}`;
}

/** Small plugins jump by large percentages every week, so they would hide what is typical */
export const TYPICAL_MIN_DOWNLOADS = 200;
const FEWEST_PLUGINS = 50;

export interface TypicalChange {
	/** The median change on the week before. -0.05 is 5% fewer. */
	change: number;
	/** Plugins that grew and that fell, among those with more than TYPICAL_MIN_DOWNLOADS the week before */
	up: number;
	down: number;
	plugins: number;
}

export function typicalChange(weeks: Array<Comparison | null>): TypicalChange | null {
	const changes = weeks
		.flatMap((week) =>
			week && week.previous > TYPICAL_MIN_DOWNLOADS ? [week.value / week.previous - 1] : []
		)
		.sort((a, b) => a - b);
	if (changes.length < FEWEST_PLUGINS) return null;
	const middle = changes.length / 2;
	return {
		change: +((changes[Math.floor(middle)] + changes[Math.ceil(middle) - 1]) / 2).toFixed(4),
		up: changes.filter((change) => change > 0).length,
		down: changes.filter((change) => change < 0).length,
		plugins: changes.length
	};
}

/** "Most plugins are down this week, and the typical one fell 5%." */
export function typicalText({ change, up, down, plugins }: TypicalChange, when = 'this week'): string {
	const most = Math.max(up, down) > 0.55 * plugins;
	const direction = !most
		? `About as many plugins are up as down ${when}`
		: `Most plugins are ${up > down ? 'up' : 'down'} ${when}`;
	const percent = Math.round(change * 100);
	const typical = !percent
		? 'and the typical one barely changed.'
		: `and the typical one ${percent > 0 ? 'rose' : 'fell'} ${Math.abs(percent)}%.`;
	return `${direction}, ${typical}`;
}
