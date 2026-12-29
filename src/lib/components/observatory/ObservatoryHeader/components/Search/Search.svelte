<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import SearchIcon from 'lucide-svelte/icons/search';
	import { listAddress } from '$lib/search/list-address';

	let open = false;
	/** Most visitors never open it, so it doesn't slow down every page. It loads as the pointer arrives. */
	let Dialog: ComponentType | null = null;

	const load = async () => {
		if (Dialog) return;
		const [module] = await Promise.all([import('./SearchDialog.svelte'), completeStyles()]);
		Dialog = module.default;
	};
	const loadAhead = () => load().catch(() => {});

	/** Without them the box would stand at the end of the page. See src/lib/server/page-styles.ts. */
	async function completeStyles() {
		const end = Date.now() + 10_000;
		while (document.querySelector('link[rel="stylesheet"][media="print"]')) {
			if (Date.now() > end) throw new Error('The styles did not load');
			await new Promise((resolve) => setTimeout(resolve, 30));
		}
	}

	/**
	 * Takes what someone types until the box is there, which then starts with those words. Phones also
	 * show their keyboard only for a field that gets the focus right when it is asked for.
	 */
	let waiting: HTMLInputElement;
	let words = '';
	let focusedBefore: Element | null = null;

	async function show() {
		focusedBefore = document.activeElement;
		open = true;
		words = waiting.value = '';
		waiting.hidden = false;
		waiting.focus({ preventScroll: true });
		try {
			await load();
		} catch {
			// Without a connection, or after a new release, the plugin list still has a search box
			if (open) openList(waiting.value.trim());
		}
	}

	function openList(search: string) {
		const { pathname, search: filters } = location;
		location.href = listAddress({ search });
		// On the list itself only the part after the # changes, which loads nothing
		if (search && pathname === '/plugins' && !filters) location.reload();
	}

	function close() {
		const isWaiting = document.activeElement === waiting;
		open = false;
		if (isWaiting && focusedBefore instanceof HTMLElement) focusedBefore.focus();
	}

	// A result that was clicked opens without reloading the page, so the box has to close itself
	afterNavigate(() => (open = false));

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			if (open) close();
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

<!-- It hands its words over only when the box takes the focus, because the dialog then selects what
the box holds, and the next letter would replace it. 16 pixels keep iPhones from zooming in.
It isn't of the type search, so that programs which look for a search field find the real one. -->
<input
	autocomplete="off"
	tabindex="-1"
	aria-label="Search or ask our agent"
	class="pointer-events-none fixed left-1/2 top-4 w-px text-base opacity-0"
	hidden={!open}
	bind:this={waiting}
	on:blur={() => (words = waiting.value)}
	on:keydown={(event) => event.key === 'Escape' && close()}
/>

{#if Dialog}
	<svelte:component this={Dialog} bind:open bind:words />
{/if}
