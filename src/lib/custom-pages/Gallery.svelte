<script lang="ts">
	// Pages that people chose to show. Each card runs the real page, small, once it scrolls into view.
	import { onMount } from 'svelte';
	import CustomFrame from './CustomFrame.svelte';
	import { PAGES_API, type GalleryPage, type SavedPage } from './saved';

	const SHOWN = 12;

	let pages: GalleryPage[] = [];
	let code: Record<string, string> = {};
	let all = false;

	const load = (node: HTMLElement, id: string) => {
		const watcher = new IntersectionObserver(async ([entry]) => {
			if (!entry.isIntersecting) return;
			watcher.disconnect();
			const response = await fetch(`${PAGES_API}/${id}`);
			const page: SavedPage | null = response.ok ? await response.json() : null;
			// Our list can be behind for a moment
			if (response.status === 404 || (page && (page.reported || !page.inGallery))) {
				pages = pages.filter((one) => one.id !== id);
			} else if (page) code = { ...code, [id]: page.html };
		});
		watcher.observe(node);
		return { destroy: () => watcher.disconnect() };
	};

	onMount(async () => {
		const response = await fetch(PAGES_API).catch(() => null);
		if (response?.ok) pages = (await response.json()).pages;
	});
</script>

{#if pages.length}
	<section class="mt-12" aria-labelledby="gallery">
		<h2 id="gallery" class="text-2xl font-semibold tracking-tight">Pages people made</h2>
		<p class="mt-1 text-muted-foreground">
			Open one and press "Make one like it" to start from there. We don't check these pages.
		</p>
		<ul class="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
			{#each all ? pages : pages.slice(0, SHOWN) as { id, title } (id)}
				<li class="relative" use:load={id}>
					<div class="small overflow-hidden rounded-xl border bg-background" aria-hidden="true" inert>
						{#if code[id]}
							<CustomFrame html={code[id]} title="" preview class="small-page" />
						{/if}
					</div>
					<a href="/p/{id}" class="mt-2 block truncate font-semibold after:absolute after:inset-0">{title}</a>
				</li>
			{/each}
		</ul>
		{#if !all && pages.length > SHOWN}
			<button type="button" class="link-button mt-6" on:click={() => (all = true)}>
				Show all {pages.length}
			</button>
		{/if}
	</section>
{/if}

<style>
	.small {
		height: 240px;
		container-type: inline-size;
	}
	/* The page is drawn as wide as on a computer, then made smaller */
	.small :global(.small-page) {
		width: 250%;
		height: 600px;
		transform: scale(0.4);
		transform-origin: 0 0;
	}
</style>
