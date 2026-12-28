<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import SearchIcon from 'lucide-svelte/icons/search';

	let open = false;
	/** Most visitors never open it, so it doesn't slow down every page. It loads as the pointer arrives. */
	let Dialog: ComponentType | null = null;

	const load = async () => (Dialog ??= (await import('./SearchDialog.svelte')).default);
	const loadAhead = () => load().catch(() => {});

	async function show() {
		open = true;
		try {
			await load();
		} catch {
			// Without a connection, or after a new release, the plugin list still has a search box
			location.href = '/plugins';
		}
	}

	// A result that was clicked opens without reloading the page, so the box has to close itself
	afterNavigate(() => (open = false));

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			if (open) open = false;
			else show();
		}
	}
</script>

<svelte:window on:keydown={handleKeydown} />

<button
	type="button"
	title="Search or ask our agent (⌘K)"
	class="inline-flex h-9 w-9 items-center justify-center gap-2 whitespace-nowrap rounded-md p-0 text-sm font-normal text-muted-foreground ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:w-auto lg:px-3"
	on:pointerenter={loadAhead}
	on:focus={loadAhead}
	on:click={show}
>
	<SearchIcon class="h-5 w-5 lg:h-4 lg:w-4" aria-hidden="true" />
	<span class="lg:hidden sr-only">Search or ask our agent</span>
	<span class="hidden lg:inline">Search or ask</span>
</button>

{#if Dialog}
	<svelte:component this={Dialog} bind:open />
{/if}
