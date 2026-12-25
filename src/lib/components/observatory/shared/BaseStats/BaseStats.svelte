<script lang="ts">
	import type { BaseStatsProps, StatCard } from './types';
	import { cn } from '$lib/utils';
	import MetricStatCard from './components/MetricStatCard.svelte';
	import ListStatCard from './components/ListStatCard.svelte';

	export let cards: StatCard[];
	export let columns: BaseStatsProps['columns'] = 3;
	export let columnWidths: string[] | undefined = undefined;

	const gridCols = {
		2: 'md:grid-cols-2',
		3: 'md:grid-cols-3',
		4: 'md:grid-cols-4'
	};

	// Custom widths apply from the same screen size as the column counts. Phones get one column.
	$: gridStyle = columnWidths ? `--card-columns: ${columnWidths.join(' ')}` : undefined;
</script>

<div class={cn(
		'grid gap-x-10 gap-y-4',
		columnWidths ? 'md:[grid-template-columns:var(--card-columns)]' : gridCols[columns] || ''
	)} style={gridStyle}>
	{#each cards as card}
		<div class="h-full">
			{#if card.type === 'custom'}
				<svelte:component this={card.component} {...card.props} />
			{:else if card.type === 'metric'}
				<MetricStatCard {card} />
			{:else if card.type === 'list'}
				<ListStatCard {card} />
			{/if}
		</div>
	{/each}
</div>
