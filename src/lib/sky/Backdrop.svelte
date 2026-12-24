<script lang="ts">
	// The sky behind every page. The plain color is there from the start, and the rest is fetched
	// and faded in once the page has loaded and the browser has nothing else to do.
	import { onMount } from 'svelte';

	let root: HTMLElement;

	onMount(() => {
		let stop: (() => void) | undefined;
		let left = false;
		const begin = async () => {
			// Without it the page only keeps its plain color
			const sky = await import('./backdrop').catch(() => null);
			if (sky && !left) stop = sky.startBackdrop(root).stop;
		};
		const whenIdle = () =>
			'requestIdleCallback' in window
				? requestIdleCallback(begin, { timeout: 4000 })
				: setTimeout(begin, 500);
		if (document.readyState === 'complete') whenIdle();
		else addEventListener('load', whenIdle, { once: true });
		return () => {
			left = true;
			removeEventListener('load', whenIdle);
			stop?.();
		};
	});
</script>

<div bind:this={root} class="sky" aria-hidden="true" data-testid="backdrop">
	<canvas></canvas>
	<canvas></canvas>
</div>

<style>
	.sky {
		position: fixed;
		inset: 0 0 auto;
		z-index: -1;
		/* Taller than the screen, because it slides up a little while someone scrolls */
		height: 110vh;
		height: 110lvh;
		overflow: hidden;
		pointer-events: none;
		background: #f1f6fb;
	}
	:global(.dark) .sky {
		background: #08080b;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 3s;
	}
	.sky:global([data-ready]) canvas {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			transition: none;
		}
	}
	@media print, (forced-colors: active), (prefers-contrast: more) {
		.sky {
			display: none;
		}
	}
</style>
