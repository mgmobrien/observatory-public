<script lang="ts">
	import { browser } from '$app/environment';
	import { afterNavigate } from '$app/navigation';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Search as SearchIcon } from 'lucide-svelte';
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
	variant="outline"
	class="relative h-7 w-9 p-0 text-muted-foreground xl:w-60 xl:justify-start xl:px-3 xl:py-1.5"
	on:click={() => (open = true)}
>
	<SearchIcon class="h-4 w-4 xl:mr-2" aria-hidden="true" />
	<span class="sr-only xl:not-sr-only">Search or ask</span>
	<kbd
		class="pointer-events-none absolute right-1.5 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 xl:flex"
		aria-hidden="true"
	>
		<span class="text-xs">⌘</span>K
	</kbd>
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
