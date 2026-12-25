<script lang="ts">
	// Starts from what someone wants to do and shows the plugins for it. Every choice is in the page
	// from the start, so that search engines and agents read all of them.
	import type { SubcategoryPageData, SubcategoryPlugin } from '$lib/subcategory-page';
	import PluginCard from './PluginCard.svelte';

	export let choices: SubcategoryPageData['choices'];
	export let plugins: SubcategoryPlugin[];
	export let guests: SubcategoryPageData['guests'];
	export let dataDate: string;

	let picked = 0;
	$: shown = new Set(choices.flatMap(({ plugins }) => plugins)).size - guests.length;
	$: byId = new Map([...plugins, ...guests].map((plugin) => [plugin.id, plugin]));
</script>

<div role="group" aria-label="What you want to do" class="flex flex-wrap gap-2">
	{#each choices as { want }, i (want)}
		<button
			type="button"
			aria-pressed={picked === i}
			class="min-h-11 rounded-full border px-4 py-2 text-left text-sm font-medium transition-colors {picked ===
			i
				? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
				: 'bg-card text-emerald-700 hover:border-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40'}"
			on:click={() => (picked = i)}>{want}</button
		>
	{/each}
</div>
{#each choices as { want, tip, plugins: ids }, i (want)}
	<div class="mt-5" hidden={picked !== i}>
		<h3 class="sr-only">{want}</h3>
		{#if tip}<p class="mb-4 max-w-3xl text-muted-foreground">{tip}</p>{/if}
		<ul class="grid gap-x-8 gap-y-3 sm:grid-cols-2 {ids.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}">
			{#each ids as id (id)}
				{@const plugin = byId.get(id)}
				{#if plugin}<li class="min-w-0"><PluginCard {plugin} {dataDate} /></li>{/if}
			{/each}
		</ul>
	</div>
{/each}
{#if plugins.length > shown}
	<p class="mt-4 text-sm text-muted-foreground">
		These are the most common jobs, not all of them. <a class="text-link" href="#all-title"
			>See all {plugins.length} plugins</a
		>
	</p>
{/if}
