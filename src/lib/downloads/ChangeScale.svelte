<script lang="ts">
	// What the colors of `changeTone` mean, and what was typical this week, above any chart that uses them
	import { formatCount } from './axis';
	import { RANGE_LENGTHS, periodWords, type Period } from './series';
	import {
		CHANGE_STEPS,
		NO_CHANGE,
		TYPICAL_MIN_DOWNLOADS,
		changeReach,
		typicalText,
		type TypicalChange
	} from './change';

	export let typical: TypicalChange | null;
	export let period: Period = 'week';

	$: when = period === 'week' ? 'this week' : `over the last ${RANGE_LENGTHS[period]}`;

	$: last = Math.round(CHANGE_STEPS[CHANGE_STEPS.length - 1].from * changeReach(period) * 100);
	const swatches = [
		...[...CHANGE_STEPS].reverse().map(({ down }) => down),
		NO_CHANGE,
		...CHANGE_STEPS.map(({ up }) => up)
	];
</script>

<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
	{#if typical}
		<p
			title="Among the {formatCount(typical.plugins)} plugins with more than {TYPICAL_MIN_DOWNLOADS} downloads in {periodWords(period).before}"
		>
			<span class="font-medium text-foreground">{typicalText(typical, when)}</span>
		</p>
	{/if}
	<p class="flex items-center gap-2 tabular-nums">
		<span>−{last}% or more</span>
		<span class="flex overflow-hidden rounded-sm" aria-hidden="true">
			{#each swatches as tone}<span class="h-3 w-4 {tone}"></span>{/each}
		</span>
		<span>+{last}% or more</span>
	</p>
</div>
