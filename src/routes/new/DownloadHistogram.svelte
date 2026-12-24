<script lang="ts">
	// How many newcomers have how many downloads
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { formatCount } from '$lib/downloads/axis';
	import { columns } from '$lib/downloads/pointing';

	export let downloads: number[];

	const STEP = 10;
	const BINS = 11;

	$: bins = Array.from({ length: BINS }, (_, i) => {
		const from = i * STEP;
		const last = i === BINS - 1;
		return {
			from,
			label: last ? `${from} or more` : `${from} to ${from + STEP - 1}`,
			count: downloads.filter((value) => value >= from && (last || value < from + STEP)).length
		};
	});
	$: max = Math.max(...bins.map(({ count }) => count));
	$: middle = [...downloads].sort((a, b) => a - b)[Math.floor(downloads.length / 2)];
</script>

<div class="pane chart-pane" style:--glow="#8b5cf6">
<PointChart
	class="h-64 border-b border-foreground/40"
	label="Plugins by downloads: {bins
		.map(({ label, count }) => `${label}, ${formatCount(count)}`)
		.join('; ')}. Use the arrow keys to read single columns."
	at={columns(BINS)}
	describe={(index) => ({
		value: `${formatCount(bins[index].count)} ${bins[index].count === 1 ? 'plugin' : 'plugins'}`,
		note: `with ${bins[index].label} downloads`
	})}
	let:index
>
	<div class="flex h-full items-end gap-1">
		{#each bins as { from, count }, i (from)}
			<div class="flex h-full flex-1 flex-col justify-end text-center text-xs">
				<span class="mb-1 tabular-nums text-muted-foreground">{count}</span>
				<span
					class="rounded-t-sm {i === index
						? 'bg-foreground'
						: middle >= from && (middle < from + STEP || i === BINS - 1)
							? 'bg-violet-600 dark:bg-violet-400'
							: 'bg-violet-300 dark:bg-violet-800'}"
					style="height:{(count / max) * 88}%"
				></span>
			</div>
		{/each}
	</div>
</PointChart>
<div class="flex gap-1 pt-1.5 text-center text-xs text-muted-foreground" aria-hidden="true">
	{#each bins as { from }, i (from)}
		<span class="flex-1">{from}{i === BINS - 1 ? '+' : ''}</span>
	{/each}
</div>
</div>
