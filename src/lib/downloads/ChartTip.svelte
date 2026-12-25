<script lang="ts">
	// The floating tip of every small chart. It lies outside the page's content, so that no table or
	// card cuts it off, and it is placed in the page, so that it scrolls along with its chart.
	import { afterNavigate } from '$app/navigation';
	import LineRows from './LineRows.svelte';
	import { spoken, tip, type Tip } from './pointing';

	const EDGE = 8;
	const GAP = 12;
	let width = 0;
	let height = 0;
	let scrollY = 0;

	afterNavigate(() => tip.set(null));

	/** The tip's corner, kept inside the page from left to right and below the top of the window */
	function corner({ x, top, bottom, place, side }: Tip, width: number, height: number, scrollY: number) {
		const end = document.documentElement.clientWidth - width - EDGE;
		if (place === 'beside') {
			const right = x + GAP;
			return { left: right <= end ? right : Math.max(EDGE, x - GAP - width), top };
		}
		const above = top - height - EDGE;
		if (side) {
			const [left, right] = [x - GAP - width, x + GAP];
			const below = bottom + EDGE;
			return {
				left: side.right ? (right <= end ? right : Math.max(EDGE, left)) : left >= EDGE ? left : Math.min(right, end),
				top: above < scrollY || (side.below && below + height < scrollY + innerHeight) ? below : above
			};
		}
		return {
			left: Math.max(EDGE, Math.min(x - width / 2, end)),
			top: place === 'below' || above < scrollY ? bottom + EDGE : above
		};
	}

	$: at = $tip && corner($tip, width, height, scrollY);
</script>

<svelte:window bind:scrollY />

{#if $tip && at}
	<div
		class="absolute z-50 w-max max-w-[min(18rem,calc(100vw-1rem))] rounded-md bg-foreground px-3 py-2 text-xs text-background shadow-md ring-1 ring-background/25"
		class:pointer-events-none={!$tip.href}
		class:invisible={!width}
		style="left:{at.left}px;top:{at.top}px"
		bind:offsetWidth={width}
		bind:offsetHeight={height}
		data-testid="chart-tip"
		aria-hidden="true"
	>
		<p class="text-sm font-semibold tabular-nums">{$tip.value}</p>
		{#if $tip.note}<p>{$tip.note}</p>{/if}
		{#if $tip.rows}<LineRows rows={$tip.rows} pointed={$tip.pointed} />{/if}
		{#if $tip.hint}<p class="mt-1 {$tip.href ? 'font-semibold' : 'opacity-75'}">{$tip.hint}</p>{/if}
		{#if $tip.href}
			<!-- The keyboard opens the page from the chart itself. The focus stays there, or the tip would close. -->
			<a
				class="absolute inset-0 rounded-md"
				href={$tip.href}
				tabindex="-1"
				aria-label={$tip.hint}
				on:mousedown|preventDefault
			></a>
		{/if}
	</div>
{/if}
<p class="sr-only" aria-live="polite">{$spoken}</p>
