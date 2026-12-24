<script lang="ts">
	// The name of the line pointed at, beside it, unless it would run off the chart
	export let name: string;
	/** The point on the line, in percent from the left and the top */
	export let x: number;
	export let y: number;
	/** Of the chart, in pixels */
	export let width: number;
	/** The side without the box of numbers */
	export let side: 'left' | 'right';

	const GAP = 10;
	const LONGEST = 192;
	/** On the left it may reach over the numbers of the grid */
	const MARGIN = 32;
	$: needed = Math.min(LONGEST, name.length * 7.5 + 20) + GAP;
	$: fits = side === 'left' ? (x / 100) * width + MARGIN > needed : (1 - x / 100) * width > needed;
</script>

{#if fits}
	<span
		class="pointer-events-none absolute z-10 max-w-48 truncate rounded-md border border-foreground/25 bg-card px-2 py-1 text-xs font-semibold text-foreground shadow-md"
		style="top: {y}%; {side === 'left' ? 'right' : 'left'}: calc({side === 'left'
			? 100 - x
			: x}% + {GAP}px); transform: translateY({y < 15 ? '30%' : '-130%'})"
		data-testid="line-name"
		aria-hidden="true">{name}</span
	>
{/if}
