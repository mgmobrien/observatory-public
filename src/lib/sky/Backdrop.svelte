<script lang="ts">
	// The sky behind every page. The plain color is there from the start, and the rest is fetched
	// and faded in once the page has loaded and the browser has nothing else to do.
	import { onMount } from 'svelte';
	import { moonSpot, skyLag } from './moon';

	let root: HTMLElement;

	onMount(() => {
		let stop: (() => void) | undefined;
		let left = false;
		const begin = async () => {
			// Without it the page only keeps its plain color
			const sky = await import('./backdrop').catch(() => null);
			if (sky && !left) stop = sky.startBackdrop(root, { placeMoon: moonSpot.set, lagged: skyLag.set }).stop;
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
	/* As high as the page, so that the browser scrolls it together with everything else */
	.sky {
		position: absolute;
		inset: 0;
		z-index: -1;
		/* Also tells the drawing how high a screen is */
		min-height: 100vh;
		min-height: 100lvh;
		overflow: hidden;
		pointer-events: none;
		background: #f1f6fb;
	}
	:global(.dark) .sky {
		background: #08080b;
	}
	canvas {
		position: absolute;
		left: 0;
		width: 100%;
		opacity: 0;
		transition: opacity 3s;
	}
	/* The space station, on the rare occasions when it passes. backdrop.ts moves it once a second. */
	.sky > :global(span) {
		position: absolute;
		top: -1.2px;
		left: -1.2px;
		width: 2.4px;
		height: 2.4px;
		border-radius: 50%;
		background: #f4f6ff;
		opacity: 0;
		transition:
			transform 1s linear,
			opacity 1s linear;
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
