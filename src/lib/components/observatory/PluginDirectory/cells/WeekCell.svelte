<script lang="ts">
	import { page } from '$app/stores';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { describeWeek, formatCount } from '$lib/downloads/axis';
	import { unpackLine } from '$lib/downloads/packed-line';
	import { weekLink } from '$lib/downloads/week-link';
	import type { Plugin } from '../types';

	export let plugin: Plugin;

	$: weeks = unpackLine(plugin.weeks ?? '');
	$: end = $page.data.dataDate as string;
	$: ago = (index: number) => weeks.length - 1 - index;
</script>

<div
	class="flex w-full flex-col-reverse items-end gap-x-4 gap-y-1 py-1 pr-1 sm:flex-row sm:items-center sm:justify-between"
>
	<span class="font-medium tabular-nums">
		{plugin.week == null ? 'Unknown' : formatCount(plugin.week)}
	</span>
	{#if weeks.filter((week) => week !== null).length > 1}
		<Sparkline
			counts={weeks}
			width={96}
			height={28}
			describe={(index) => ({
				...describeWeek(weeks[index], end, ago(index)),
				hint: weeks[index] === null ? undefined : 'Open this week in the full chart'
			})}
			href={(index) => `/plugins/${plugin.id}${weekLink(end, ago(index))}`}
		/>
	{/if}
</div>
