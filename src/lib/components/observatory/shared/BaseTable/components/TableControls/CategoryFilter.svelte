<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { categoryIcons } from '$lib/config/observatory/categoryIcons';
	import { ChevronDown } from 'lucide-svelte';

	export let categories: Array<{ id: string; name: string }>;
	export let value = '';
	let isOpen = false;

	const dispatch = createEventDispatcher<{
		select: string;
	}>();

	// Pre-sort categories once
	$: sortedCategories = categories.sort((a, b) => a.name.localeCompare(b.name));

	function handleSelect(categoryId: string) {
		dispatch('select', categoryId);
		isOpen = false;
	}
</script>

<DropdownMenu.Root bind:open={isOpen}>
	<DropdownMenu.Trigger
		class="inline-flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary/80"
	>
		<span>
			{value ? sortedCategories.find((c) => c.id === value)?.name : 'Filter by category'}
		</span>
		<ChevronDown class="h-4 w-4" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content sideOffset={4} align="end">
		{#if value}
			<DropdownMenu.Item
				class="flex cursor-pointer items-center gap-2 px-3 py-1 text-sm outline-none transition-colors hover:bg-muted focus:bg-muted"
				on:click={() => handleSelect('')}
			>
				Show all categories
			</DropdownMenu.Item>
			<DropdownMenu.Separator />
		{/if}
		{#each sortedCategories as cat}
			<DropdownMenu.Item
				class="flex cursor-pointer items-center gap-2 px-3 py-1 text-sm outline-none transition-colors hover:bg-muted focus:bg-muted"
				on:click={() => handleSelect(cat.id)}
			>
				<div class="flex w-full items-center gap-2">
					{#if categoryIcons[cat.id]}
						<svelte:component this={categoryIcons[cat.id]} class="h-4 w-4" aria-hidden="true" />
					{/if}
					{cat.name}
				</div>
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
