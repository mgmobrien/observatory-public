import { formatCount } from '$lib/downloads/axis';
import { percentText } from '$lib/downloads/change';
import { periodWords, toDay, type Period } from '$lib/downloads/series';
import type { WeekChanges } from '$lib/page-data';
import type { ThisWeek } from '$lib/this-week';

export type ChartKind = 'movers' | 'leaders' | 'newest';

export interface Story {
	kind: ChartKind;
	/** On its button */
	label: string;
	value: string;
	/** Named before `text`, as a link */
	name?: string;
	text: string;
	href: string;
	/** How to read the chart */
	caption: string;
	/** Where the big number and the link after the caption lead, when not to `href` */
	deeper?: { href: string; text: string };
}

export function prepareStories({ movers, places, newest }: WeekChanges, week: ThisWeek, period: Period = 'week'): Story[] {
	const before = periodWords(period).before;
	const stories: Story[] = [];

	const riser = movers.find(({ change }) => change > 0);
	const faller = movers.find(({ change }) => change < 0);
	const top = riser ?? faller;
	if (top)
		stories.push({
			kind: 'movers',
			label: 'Movers',
			value: `${riser ? '+' : '−'}${formatCount(top.value)}`,
			name: top.name,
			text: riser
				? `gained the most downloads on ${before}${faller ? `, and ${faller.name} lost the most` : ''}`
				: `lost the most downloads on ${before}`,
			href: `/plugins/${top.id}`,
			caption:
				'The bigger the tile, the more downloads a plugin gained (green) or lost (orange). A stronger color is a bigger percentage. The two periods are compared over the days that Obsidian counted in both.'
		});

	const [leader] = places.plugins;
	stories.push({
		kind: 'leaders',
		label: 'Weekly leaders',
		value: places.streak > 1 ? `${places.streak} weeks` : formatCount(leader.week),
		name: leader.name,
		text:
			places.streak > 1
				? 'has been the most downloaded plugin for this long'
				: 'is the new most downloaded plugin of the week',
		href: `/plugins/${leader.id}`,
		deeper: { href: '/leaders', text: 'Compare the leaders over any period' },
		caption: `Places by weekly downloads over ${leader.ranks.length} weeks, including updates. A plugin can place too low in a week when Obsidian missed a day of its counts.`
	});

	const added = week.weeks[week.weeks.length - 1].added ?? 0;
	// Without downloads there are no dots to show
	if (newest.length)
		stories.push({
			kind: 'newest',
			label: 'New plugins',
			value: formatCount(added),
			text: `new plugins this week${compareArrivals(week)}`,
			href: '/new',
			caption:
				'Dots further right arrived later, and higher ones had more downloads this week. They show the most downloaded plugins from the last four weeks. Each line is about three times the one below.'
		});
	return stories;
}

/**
 * This week's new plugins beside the average of the four weeks before. Not beside last year: until
 * May 2026 few plugins got through Obsidian's review queue, so that would show the queue ending.
 */
export function compareArrivals({ weeks }: Pick<ThisWeek, 'weeks'>): string {
	const counts = weeks.slice(-5).map(({ added }) => added);
	if (counts.length < 5 || counts.includes(null)) return '';
	const now = counts.pop()!;
	const usual = Math.round(counts.reduce<number>((sum, count) => sum + count!, 0) / counts.length);
	if (now === usual) return ', the same as the weekly average of the four weeks before';
	return `, ${now > usual ? 'up' : 'down'} from an average of ${formatCount(usual)} a week in the four weeks before`;
}

/** A different story opens the page each day */
export const storyOfTheDay = (stories: Story[], date: string) => toDay(date) % stories.length;
