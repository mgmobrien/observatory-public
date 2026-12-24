<script lang="ts">
	// Draws a maker's notes from the tree in $lib/changes. Never use {@html} here: strangers write them.
	import type { Block } from '$lib/changes';
	import NoteText from './NoteText.svelte';

	export let notes: Block[];
	/** Inside a list item or a quote, where lines sit closer together */
	export let nested = false;
</script>

<div class={nested ? 'space-y-1' : 'space-y-3'}>
	{#each notes as block}
		{#if block.is === 'heading'}
			<p class="pt-1 font-semibold"><NoteText of={block.of} /></p>
		{:else if block.is === 'text'}
			<p class="break-words"><NoteText of={block.of} /></p>
		{:else if block.is === 'list'}
			<svelte:element
				this={block.ordered ? 'ol' : 'ul'}
				class="space-y-1 pl-5 marker:text-muted-foreground {block.ordered ? 'list-decimal' : 'list-disc'}"
			>
				{#each block.items as item}
					<li><svelte:self notes={item} nested /></li>
				{/each}
			</svelte:element>
		{:else if block.is === 'quote'}
			<div class="border-l-2 pl-4 text-muted-foreground"><svelte:self notes={block.of} nested /></div>
		{:else if block.is === 'code'}
			<pre class="overflow-x-auto rounded-md bg-muted p-3 text-xs">{block.text}</pre>
		{:else if block.is === 'table'}
			<div class="overflow-x-auto">
				<table class="text-sm">
					<thead>
						<tr class="border-b text-left">
							{#each block.head as cell}<th class="py-1 pr-4 font-semibold"><NoteText of={cell} /></th>{/each}
						</tr>
					</thead>
					<tbody>
						{#each block.rows as row}
							<tr class="border-b">
								{#each row as cell}<td class="py-1 pr-4 align-top"><NoteText of={cell} /></td>{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/each}
</div>
