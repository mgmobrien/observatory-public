<script lang="ts">
	import type { MetricStatCard } from '../types';
	import { Card } from '$lib/components/ui/card';
	import StatValue from './StatValue.svelte';

	export let card: MetricStatCard;
</script>

<Card class="h-full bg-accent/40">
	<div class="flex h-full flex-col p-6">
		<h2 class="pb-4 text-sm font-medium text-muted-foreground">{card.title}</h2>

		<!-- Main metric -->
		<div class="flex items-baseline gap-2">
			<StatValue value={card.mainMetric.value} large={true} />
			{#if card.mainMetric.label}
				<span class="text-2xl text-muted-foreground">{card.mainMetric.label}</span>
			{/if}
		</div>
		{#if card.mainMetric.change}
			<div class="text-sm text-muted-foreground">
				{card.mainMetric.change.value}
				{card.mainMetric.change.label}
			</div>
		{/if}

		<!-- Supporting metrics -->
		{#if card.supportingMetrics?.length}
			<div class="mt-auto space-y-2 border-t pt-4">
				{#each card.supportingMetrics as metric}
					<div class="flex items-center justify-between">
						<StatValue value={metric.value} isDownloads={true} />
						{#if metric.label}
							<span class="text-sm text-muted-foreground">{metric.label}</span>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
</Card>
