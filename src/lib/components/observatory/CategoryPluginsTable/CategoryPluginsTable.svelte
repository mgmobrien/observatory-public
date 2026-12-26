<script lang="ts">
	import BaseTable from '../shared/BaseTable/BaseTable.svelte';
	import type { CategoryPlugin } from './types';
	import { categoryColumns } from './config/columns';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import type { FilterConfig } from '../shared/BaseTable/types/filterConfig';
	import { filterPlugins } from '../shared/BaseTable/utils/filtering';
	import { tick } from 'svelte';

	export let plugins: CategoryPlugin[];
	/** Color index of each plugin that the chart shows */
	export let chartColors: Map<string, number>;
	export let onToggleVisibility: (id: string) => void;
	export let showingAll = false;
	export let isLoading = false;
	export let loadError: string | null = null;
	export let totalCount = 0;
	export let onToggleShowAll: () => void;
	/** Whether someone is searching, which needs every plugin of the category */
	export let searching = false;

	/** Plugins that show before "Show all" */
	const TOP = 10;

	let filteredPlugins: CategoryPlugin[] = [];

	$: visibleIds = new Set(chartColors.keys());
	$: getPluginColor = (plugin: CategoryPlugin) =>
		visibleIds.has(plugin.id) ? LINE_COLORS[chartColors.get(plugin.id)!].fill : '';

	let activeFilters: FilterConfig = {
		search: '',
		tags: []
	};

	$: filterOptions = {
		categories: [],
		tags: Array.from(new Set(plugins.flatMap((p) => p.tags || [])))
	};

	$: searching = !!activeFilters.search?.trim();
	$: filteredPlugins = searching
		? (filterPlugins(plugins, activeFilters) as CategoryPlugin[])
		: showingAll
			? plugins
			: plugins.slice(0, TOP);

	let toggleButton: HTMLElement;

	async function toggleShowAll() {
		const closing = showingAll;
		onToggleShowAll();
		if (!closing) return;
		// The page is suddenly much shorter, so stay at the end of the list
		await tick();
		toggleButton?.scrollIntoView({ block: 'center' });
	}

	let loading = {
		state: isLoading ? 'loading' : ('idle' as const),
		isLoading,
		error: undefined
	};

	$: {
		loading = {
			...loading,
			state: isLoading ? 'loading' : 'idle',
			isLoading
		};
	}

	const tableEvents = {
		onSort: (_column: string) => {},
		onFilter: (filters: FilterConfig) => {
			activeFilters = filters;
		},
		onError: (error: Error) => {
			loading = {
				state: 'error',
				isLoading: false,
				error: error.message
			};
		}
	};
</script>

<div class="space-y-4">
	{#if loadError}
		<p class="text-sm text-destructive" role="alert">{loadError}</p>
	{/if}

	<BaseTable
		plugins={filteredPlugins}
		mode="category"
		showControls={{
			search: true,
			toggles: true
		}}
		columns={categoryColumns}
		{visibleIds}
		{onToggleVisibility}
		{getPluginColor}
		{loading}
		events={tableEvents}
		{filterOptions}
		{activeFilters}
	/>
	{#if searching}
		<p class="text-sm text-muted-foreground" role="status">
			{#if !loading.isLoading && filteredPlugins.length}
				{filteredPlugins.length.toLocaleString('en-US')} matching {filteredPlugins.length === 1
					? 'plugin'
					: 'plugins'}
			{/if}
		</p>
	{:else if totalCount > TOP}
		<button
			type="button"
			class="link-button"
			bind:this={toggleButton}
			on:click={toggleShowAll}
			disabled={loading.isLoading}
		>
			{#if loading.isLoading}
				Loading...
			{:else}
				{showingAll ? `Show only the top ${TOP}` : `Show all ${totalCount.toLocaleString('en-US')}`}
			{/if}
		</button>
	{/if}
</div>
