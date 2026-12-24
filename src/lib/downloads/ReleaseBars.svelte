<script lang="ts">
	// Downloads a day as thin bars, with the days of new versions in orange. Two shapes are
	// drawn in all, so that a page can hold hundreds of these.
	import { describeDay } from './axis';
	import PointChart from './PointChart.svelte';
	import { columns } from './pointing';
	import { toDate, toDay } from './series';
	import { weekLink } from './week-link';

	export let id: string;
	export let name: string;
	/** The last day */
	export let end: string;
	export let daily: Array<number | null>;
	/** Indexes in `daily` */
	export let releases: number[];
	/** See PointChart.svelte */
	export let listed = false;

	const HEIGHT = 40;

	$: max = Math.max(1, ...daily.map((count) => count ?? 0));
	const bars = (days: number[], daily: Array<number | null>, max: number) =>
		days
			.filter((day) => daily[day])
			.map((day) => `M${day + 0.12} ${HEIGHT}V${+(HEIGHT * (1 - daily[day]! / max)).toFixed(1)}h.76V${HEIGHT}Z`)
			.join('');
	function describe(day: number) {
		const date = toDate(toDay(end) - (daily.length - 1 - day));
		const { value, note } = describeDay(daily[day], date);
		return {
			value,
			note: releases.includes(day) ? `${note}, when a new version appeared` : note,
			hint: 'Open this week in the full chart'
		};
	}
	$: others = daily.map((_, day) => day).filter((day) => !releases.includes(day));
</script>

<PointChart
	at={columns(daily.length)}
	{describe}
	href={(day) => `/plugins/${id}${weekLink(end, Math.floor((daily.length - 1 - day) / 7))}`}
	label="Downloads of {name} on each of the last {daily.length} days"
	{listed}
	class="h-full"
	let:index
>
	{#if index !== null}
		<span
			class="absolute inset-y-0 bg-foreground/15"
			style="left:{(index / daily.length) * 100}%;width:{100 / daily.length}%"
		></span>
	{/if}
	<svg
		viewBox="0 0 {daily.length} {HEIGHT}"
		preserveAspectRatio="none"
		class="block h-full w-full"
		aria-hidden="true"
	>
		<path d={bars(others, daily, max)} class="fill-blue-600/50 dark:fill-blue-400/60" />
		<path d={bars(releases, daily, max)} class="fill-orange-500" />
	</svg>
</PointChart>
