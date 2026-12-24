<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { ChevronDown } from 'lucide-svelte';

	export let selectedTags: string[] = [];
	export let availableTags: string[] = [];
	export let tagGroups: Record<string, string[]> = {};
	let isOpen = false;

	const dispatch = createEventDispatcher<{
		tagsChange: string[];
	}>();

	function toggleTag(tag: string) {
		const newTags = selectedTags.includes(tag)
			? selectedTags.filter((t) => t !== tag)
			: [...selectedTags, tag];
		dispatch('tagsChange', newTags);
	}
</script>

<DropdownMenu.Root bind:open={isOpen}>
	<DropdownMenu.Trigger
		class="inline-flex items-center gap-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary/80"
	>
		<span>Filter by tag {selectedTags.length ? `(${selectedTags.length})` : ''}</span>
		<ChevronDown class="h-4 w-4" aria-hidden="true" />
	</DropdownMenu.Trigger>

	<DropdownMenu.Content class="w-[400px] p-4" align="end">
		{#if selectedTags.length}
			<div class="mb-4 border-b pb-2">
				<button
					class="text-sm text-muted-foreground hover:text-foreground"
					on:click={() => dispatch('tagsChange', [])}
				>
					Clear all tags
				</button>
			</div>
		{/if}

		<div class="grid grid-cols-2 gap-x-8 gap-y-4">
			{#each Object.entries(tagGroups) as [groupName, tags]}
				<div>
					<div class="mb-2 font-medium">{groupName}</div>
					{#each tags.filter((t) => availableTags.includes(t)) as tag}
						<button
							class="block w-full rounded px-2 py-1 text-left text-sm transition-colors
								{selectedTags.includes(tag) ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}"
							on:click={() => toggleTag(tag)}
						>
							{tag}
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</DropdownMenu.Content>
</DropdownMenu.Root>
