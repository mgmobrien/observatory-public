<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import type { CountedSubcategory } from '$lib/subcategories';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';

	/** Those of one category */
	export let subcategories: CountedSubcategory[];
	export let value = '';

	const dispatch = createEventDispatcher<{ select: string }>();
	const item =
		'flex cursor-pointer items-center gap-2 px-3 py-1 text-sm outline-none transition-colors hover:bg-muted focus:bg-muted';

	$: chosen = subcategories.find(({ id }) => id === value);
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="inline-flex items-center gap-2 rounded-md -ml-3 px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-secondary"
	>
		<span>{chosen?.name ?? 'Filter by subcategory'}</span>
		<ChevronDown class="h-4 w-4 shrink-0" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content sideOffset={4} align="end" class="max-h-[70vh] overflow-y-auto">
		{#if chosen}
			<DropdownMenu.Item class={item} on:click={() => dispatch('select', '')}>
				Show all subcategories
			</DropdownMenu.Item>
			<DropdownMenu.Separator />
		{/if}
		{#each subcategories as { id, name, count } (id)}
			<DropdownMenu.Item class={item} on:click={() => dispatch('select', id)}>
				<span class="flex-1">{name}</span>
				<span class="tabular-nums text-muted-foreground">{count.toLocaleString('en-US')}</span>
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
