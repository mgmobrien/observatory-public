<script lang="ts">
	/** The site's logo, used like a Lucide icon */
	import { DOME } from '$lib/dome';
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width="24"
	height="24"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	{...$$restProps}
>
	{#each DOME as d}
		<path {d} />
	{/each}
</svg>
