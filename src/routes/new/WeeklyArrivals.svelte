<script lang="ts">
	// New plugins in each week, with this week in green
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import { dateTicks, formatCount, shortDate, valueTicks } from '$lib/downloads/axis';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import { RANGE_DAYS, toDate, toDay, type Range } from '$lib/downloads/series';
	import { onMount } from 'svelte';
	import { askedOf, pickFrom, type ShareChoice } from '$lib/share';
	import type { ThisWeek } from '$lib/this-week';

	export let week: Pick<ThisWeek, 'weeks' | 'end'>;

	const BAR_WIDTH = 0.8;
	let hovered: number | null = null;

	/** The file held two years until December 24, 2026, and holds every week since */
	$: ranges = (['half', 'year', 'all'] as Range[]).filter(
		(value) => value !== 'all' || week.weeks.length > 104
	);
	let range: Range = 'year';
	/** What a link to this chart carries */
	export let choice: ShareChoice = {};
	$: choice = { period: range === 'year' ? undefined : range };
	onMount(() => (range = pickFrom(ranges, askedOf('weeks')?.period) ?? range));
	$: shown = range === 'half' ? RANGE_DAYS.half / 7 : range === 'year' ? RANGE_DAYS.year / 7 : week.weeks.length;
	$: values = week.weeks.slice(-shown).map(({ added }) => added);
	$: max = Math.max(1, ...values.map((value) => value ?? 0)) * 1.05;
	$: weekEnd = (index: number) => toDate(toDay(week.end) - 7 * (values.length - 1 - index));
	$: from = toDate(toDay(weekEnd(0)) - 6);
	$: dates = dateTicks(from, week.end).map((tick) => ({
		...tick,
		position: (toDay(tick.date) - toDay(from)) / 7
	}));
</script>

<div class="mb-5"><RangePicker {ranges} bind:value={range} /></div>
<ChartFrame
	label="New plugins a week, over {values.length} weeks. The latest week had {formatCount(
		values[values.length - 1] ?? 0
	)}. Use the arrow keys to read single values."
	count={values.length}
	{max}
	valueLines={valueTicks(max)}
	unit="New plugins each week. Obsidian started automatic reviews on May 12, 2026, and cleared its queue."
	{dates}
	bind:hovered
>
	{#each values as value, i}
		{#if value}
			<rect
				x={i + (1 - BAR_WIDTH) / 2}
				y={max - value}
				width={BAR_WIDTH}
				height={value}
				class={i === values.length - 1
					? 'fill-emerald-600 dark:fill-emerald-500'
					: i === hovered
						? 'fill-zinc-600 dark:fill-zinc-300'
						: 'fill-zinc-300 dark:fill-zinc-700'}
			/>
		{/if}
	{/each}
	<svelte:fragment slot="tooltip" let:index>
		{@const value = values[index] ?? null}
		<p class="text-sm font-semibold tabular-nums">
			{value === null ? 'No count' : formatCount(value)}
		</p>
		<p>Week to {shortDate(weekEnd(index))}</p>
	</svelte:fragment>
	<div slot="beneath" class="border-t border-foreground/40"></div>
</ChartFrame>
