<script lang="ts">
	// Loaded by Search.svelte when someone reaches for the search
	import * as Dialog from '$lib/components/ui/dialog';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';

	export let open: boolean;
	/** What was typed while this loaded */
	export let words: string;
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="top-4 block max-h-[calc(100dvh-2rem)] max-w-2xl translate-y-0 overflow-y-auto p-4 sm:top-[12vh]"
	>
		<Dialog.Title class="mb-3 text-base font-semibold">Search or ask our agent</Dialog.Title>
		<SearchOrAsk id="header-search" bind:value={words} />
	</Dialog.Content>
</Dialog.Root>
