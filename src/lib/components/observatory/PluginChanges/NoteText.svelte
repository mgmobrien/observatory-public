<script lang="ts">
	import type { Inline } from '$lib/changes';

	export let of: Inline[];
</script>

{#each of as item}{#if typeof item === 'string'}{item}{:else if item.is === 'code'}<code
			class="break-words rounded bg-muted px-1 py-0.5 text-[0.9em]">{item.text}</code
		>{:else if item.is === 'link'}<a
			class="text-link break-words"
			href={item.href}
			rel="nofollow ugc noopener"><svelte:self of={item.of} /></a
		>{:else}<svelte:element this={item.is}><svelte:self of={item.of} /></svelte:element>{/if}{/each}
