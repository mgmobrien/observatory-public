<script lang="ts">
	// Plugins of the last four weeks as dots: the day they arrived against this week's downloads
	import PluginScatter from '$lib/downloads/PluginScatter.svelte';
	import { dateTicks, longDate } from '$lib/downloads/axis';
	import { toDay } from '$lib/downloads/series';
	import type { ArrivalDot } from '$lib/page-data';

	/** Most downloaded first */
	export let plugins: ArrivalDot[];
	/** First and last of the seven days */
	export let start: string;
	export let end: string;
	export let hidden = new Set<string>();

	const colors = { orange: 'Arrived this week', blue: 'Arrived earlier' };

	$: from = plugins.reduce((min, { date }) => (date < min ? date : min), start);
	$: place = (date: string) =>
		1 + ((toDay(date) - toDay(from)) / (toDay(end) - toDay(from))) * 98;
	$: dots = plugins.map(({ id, name, date, downloads }) => ({
		id,
		name,
		value: downloads,
		x: place(date),
		highlight: date >= start,
		note: `downloads this week, arrived on ${longDate(date)}`
	}));
</script>

<PluginScatter label="New plugins by downloads this week" {dots} {colors} bind:hidden>
	<div slot="axis" class="relative h-4">
		{#each dateTicks(from, end) as { date, label } (date)}
			<span
				class="absolute whitespace-nowrap {place(date) > 95 ? '-translate-x-full' : '-translate-x-1/2'}"
				style="left:{place(date)}%"
				>{label}</span
			>
		{/each}
	</div>
</PluginScatter>
