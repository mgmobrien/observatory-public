<script lang="ts">
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { categoryIcons } from '$lib/config/observatory/categoryIcons';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';

	export let categories: Array<{ id: string; name: string }>;
	let isOpen = false;

	$: sortedCategories = [...categories].sort((a, b) => a.name.localeCompare(b.name));

	function handleSelect() {
		isOpen = false;
	}
</script>

<div class="mb-6">
	<DropdownMenu.Root bind:open={isOpen}>
		<DropdownMenu.Trigger
			class="inline-flex items-center gap-2 rounded-md -ml-3 px-3 py-2 text-sm font-medium transition-colors hover:bg-secondary"
		>
			<span>Jump to category</span>
			<ChevronDown class="h-4 w-4" aria-hidden="true" />
		</DropdownMenu.Trigger>
		<DropdownMenu.Content sideOffset={4}>
			{#each sortedCategories as cat}
				<DropdownMenu.Item
					class="flex cursor-pointer items-center gap-2 px-3 py-1 text-sm outline-none transition-colors hover:bg-muted focus:bg-muted"
				>
					<a
						href="/categories/{cat.id}"
						data-sveltekit-reload
						class="flex w-full items-center gap-2"
						on:click={handleSelect}
					>
						{#if categoryIcons[cat.id]}
							<svelte:component this={categoryIcons[cat.id]} class="h-4 w-4" aria-hidden="true" />
						{/if}
						{cat.name}
					</a>
				</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>
