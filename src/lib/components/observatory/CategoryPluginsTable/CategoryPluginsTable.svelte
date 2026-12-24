<script lang="ts">
	import BaseTable from '../shared/BaseTable/BaseTable.svelte';
	import type { CategoryPlugin } from './types';
	import { Button } from '$lib/components/ui/button';
	import { categoryColumns } from './config/columns';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import type { FilterConfig } from '../shared/BaseTable/types/filterConfig';
	import { memoizedSearch } from '../shared/BaseTable/utils/filtering';

	export let plugins: CategoryPlugin[];
	/** Color index of each plugin that the chart shows */
	export let chartColors: Map<string, number>;
	export let onToggleVisibility: (id: string) => void;
	export let showingAll = false;
	export let isLoading = false;
	export let loadError: string | null = null;
	export let totalCount = 0;
	export let onToggleShowAll: () => void;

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

	$: {
		// Apply search/tag filters first if they exist
		const searchFiltered =
			activeFilters.search || activeFilters.tags?.length
				? memoizedSearch(plugins, activeFilters)
				: plugins;

		// Then apply show all/top 10 filter
		filteredPlugins = showingAll ? searchFiltered : searchFiltered.slice(0, 10);
	}

	$: displayCount = showingAll ? totalCount : Math.min(10, filteredPlugins.length);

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
	<div class="flex items-center justify-between">
		<p class="text-sm text-muted-foreground">
			{#if activeFilters.search || activeFilters.tags?.length}
				Showing {filteredPlugins.length} matching plugins
			{:else}
				Showing {displayCount} plugins
			{/if}
		</p>
		<Button variant="outline" on:click={onToggleShowAll} disabled={loading.isLoading}>
			{#if loading.isLoading}
				Loading...
			{:else}
				{showingAll ? 'Show top 10' : `Show all (${totalCount})`}
			{/if}
		</Button>
	</div>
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
</div>
