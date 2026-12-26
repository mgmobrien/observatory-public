<script lang="ts">
	import { browser } from '$app/environment';
	import { afterNavigate } from '$app/navigation';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import SearchIcon from 'lucide-svelte/icons/search';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';

	let open = false;

	// A result that was clicked opens without reloading the page, so the box has to close itself
	afterNavigate(() => (open = false));

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			open = !open;
		}
	}
</script>

<svelte:window on:keydown={handleKeydown} />

<Button
	variant="ghost"
	title="Search or ask"
	class="h-9 w-9 p-0"
	on:click={() => (open = true)}
>
	<SearchIcon class="h-5 w-5" aria-hidden="true" />
	<span class="sr-only">Search or ask</span>
</Button>

{#if browser}
	<Dialog.Root bind:open>
		<Dialog.Content
			class="top-4 block max-h-[calc(100dvh-2rem)] max-w-2xl translate-y-0 overflow-y-auto p-4 sm:top-[12vh]"
		>
			<Dialog.Title class="mb-3 text-base font-semibold">Search or ask</Dialog.Title>
			<SearchOrAsk id="header-search" />
		</Dialog.Content>
	</Dialog.Root>
{/if}
