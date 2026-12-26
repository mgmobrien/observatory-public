<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import Menu from 'lucide-svelte/icons/menu';
	import X from 'lucide-svelte/icons/x';
	import { resetMode, setMode, userPrefersMode } from 'mode-watcher';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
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
		title="Menu"
		class="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-md text-foreground transition-colors hover:bg-accent [&::-webkit-details-marker]:hidden"
	>
		<svelte:component this={open ? X : Menu} class="h-5 w-5" aria-hidden="true" />
		<span class="sr-only">Menu</span>
	</summary>
	<div
		class="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-background shadow-lg"
	>
		<div class="container grid max-w-screen-2xl grid-cols-2 gap-x-6 gap-y-6 py-6 sm:grid-cols-4 sm:py-8">
			{#each navGroups as group}
				<div>
					<p class="px-3 text-xs text-muted-foreground">{group.title}</p>
					<ul class="mt-1.5">
						{#each group.pages as page}
							<li>
								<a
									href={page.path}
									aria-current={page.path === current ? 'true' : undefined}
									on:click={close}
									class="block rounded-md px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent {page.path ===
									current
										? 'bg-accent'
										: ''}"
								>
									{page.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
			<div class="px-3">
				<p class="mb-1.5 text-xs text-muted-foreground">Colors</p>
				<SegmentedControl
					label="Colors"
					options={[
						{ value: 'light', label: 'Light' },
						{ value: 'dark', label: 'Dark' },
						{ value: 'system', label: 'System' }
					]}
					value={$userPrefersMode}
					change={(mode) => (mode === 'system' ? resetMode() : setMode(mode))}
				/>
			</div>
		</div>
	</div>
</details>
