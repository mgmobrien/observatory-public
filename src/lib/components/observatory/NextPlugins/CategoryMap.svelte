<script lang="ts">
	// Plugins of one category as dots: how long ago the latest version came against this week's
	// downloads, so that the busy and the quiet ones stand apart.
	import { shortDate } from '$lib/downloads/axis';
	import PluginScatter from '$lib/downloads/PluginScatter.svelte';
	import { toDay } from '$lib/downloads/series';
	import type { MapDot } from '$lib/next-plugins';

	export let id: string;
	/** Ids of the plugins most like this one */
	export let similar: string[];
	export let map: MapDot[];
	export let categoryName: string;
	export let dataDate: string;
	export let hidden = new Set<string>();

	const MARKS: Array<[number, string]> = [
		[0, 'Today'],
		[7, '1 week'],
		[30, '1 month'],
		[91, '3 months'],
		[365, '1 year'],
		[1096, '3 years']
	];
	const LONGEST = 2200;
	/** Newest on the right. Logarithmic, because most plugins had a version in the last few months. */
	const place = (days: number) =>
		98 - (Math.log(Math.min(days, LONGEST) / 3 + 1) / Math.log(LONGEST / 3 + 1)) * 96;

	$: dots = [...map]
		.sort((a, b) => b.week - a.week)
		.map(({ id: other, name, week, version }) => ({
			id: other,
			name,
			value: week,
			x: place(Math.max(0, toDay(dataDate) - toDay(version))),
			highlight: similar.includes(other),
			note: `downloads this week, latest version ${shortDate(version)}`
		}));
</script>

<PluginScatter
	label="Plugins in {categoryName} by downloads this week and the age of their latest version"
	{dots}
	self={id}
	bind:hidden
	colors={{ orange: 'Similar plugins', blue: `Others in ${categoryName}` }}
	wide={{ width: 1000, height: 420, letter: 7.2, count: 22 }}
>
	<div slot="axis">
		<div class="relative h-4">
			{#each MARKS as [days, label] (days)}
				<span
					class="absolute whitespace-nowrap {days === 30 ? 'hidden sm:block' : ''} {days ? '-translate-x-1/2' : '-translate-x-full'}"
					style="left:{days ? place(days) : 100}%">{label}</span
				>
			{/each}
		</div>
		<p class="mt-1 text-center">Time since the latest version</p>
	</div>
</PluginScatter>
