<script lang="ts">
	import type { Piece } from '$lib/plugin-profile';

	export let pieces: Piece[];
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: the words come from strangers' text. -->
{#each pieces as piece}{#if typeof piece === 'string'}{piece}{:else if piece.quote}<a
			href={piece.href}
			title="“{piece.quote}”"
			rel="nofollow"
			class="text-link whitespace-nowrap text-sm">{piece.text}</a
		>{:else}<a href={piece.href} class="text-link">{piece.text}</a>{/if}{/each}
