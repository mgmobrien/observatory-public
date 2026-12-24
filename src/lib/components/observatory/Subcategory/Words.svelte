<script lang="ts">
	// A sentence whose plugins are links
	import type { Text } from '$lib/subcategory-news';

	export let text: Text;
</script>

{#each text as part}{#if typeof part === 'string'}{part}{:else}<a
			class="text-link relative z-10 font-medium"
			href="/plugins/{part.id}">{part.name}</a
		>{/if}{/each}
