<script lang="ts">
	// Answers a click on a link at once, while the next page is on its way
	import { navigating } from '$app/stores';

	// Sorting or searching a list keeps the page, and the list shows that it is loading
	$: loading = $navigating?.to && $navigating.from?.url.pathname !== $navigating.to.url.pathname;
</script>

{#if loading}
	<div class="fixed inset-x-0 top-0 z-[70] h-1 overflow-hidden" data-testid="loading-bar" aria-hidden="true">
		<div class="bar h-full bg-emerald-600 dark:bg-emerald-500"></div>
	</div>
{/if}

<style>
	.bar {
		transform-origin: left;
		transform: scaleX(0.9);
		animation: fill 4s cubic-bezier(0.1, 0.8, 0.2, 1);
	}

	@keyframes fill {
		from {
			transform: scaleX(0.15);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bar {
			animation: none;
		}
	}
</style>
