<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import Menu from 'lucide-svelte/icons/menu';
	import X from 'lucide-svelte/icons/x';
	import { navGroups } from '$lib/navigation';

	/** The address of the menu page that the visitor is on or below */
	export let current: string | undefined;

	let menu: HTMLDetailsElement;
	let open = false;

	// Asks the element itself, because `open` follows it a moment later
	const close = () => menu.open && (menu.open = false);

	afterNavigate(close);

	function closeOutside(e: MouseEvent) {
		if (!menu.contains(e.target as Node)) close();
	}

	function closeOnEscape(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !menu.open) return;
		close();
		menu.querySelector('summary')?.focus();
	}

	function closeOnLeave(e: FocusEvent) {
		if (e.relatedTarget && !menu.contains(e.relatedTarget as Node)) close();
	}
</script>

<svelte:window on:click={closeOutside} on:keydown={closeOnEscape} />

<!-- A details element, so that the menu opens before the scripts have loaded, or without them -->
<details bind:this={menu} bind:open on:focusout={closeOnLeave}>
	<summary
		class="flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-md px-2.5 font-medium text-foreground transition-colors hover:bg-accent [&::-webkit-details-marker]:hidden"
	>
		<svelte:component this={open ? X : Menu} class="h-4 w-4" aria-hidden="true" />
		Menu
	</summary>
	<div
		class="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-background shadow-lg"
	>
		<div class="container grid max-w-screen-2xl gap-x-8 gap-y-5 py-5 sm:grid-cols-3 sm:py-7">
			{#each navGroups as group}
				<div>
					<p class="px-3 text-sm font-semibold text-foreground">{group.title}</p>
					<ul class="mt-1.5">
						{#each group.pages as page}
							<li>
								<a
									href={page.path}
									aria-current={page.path === current ? 'true' : undefined}
									on:click={close}
									class="block rounded-md px-3 py-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 {page.path ===
									current
										? 'bg-accent'
										: ''}"
								>
									<span class="text-sm font-medium text-emerald-700 dark:text-emerald-400"
										>{page.label}</span
									>
									<span class="block text-[13px] text-muted-foreground">{page.about}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</div>
</details>
