<script lang="ts">
	import type {
		Column,
		Plugin,
		TableControls,
		TableEvents,
		LoadingStateInfo,
		FilterConfig,
		FilterOptions,
		PaginationState
	} from './types';
	import { createTableStore } from './stores/tableStore';
	import { tick } from 'svelte';
	import { filterPlugins } from './utils/filtering';
	import SearchInput from './components/SearchInput/SearchInput.svelte';
	import TableHeader from './components/TableHeader/TableHeader.svelte';
	import TableRow from './components/TableRow/TableRow.svelte';
	import TablePagination from './components/TablePagination/TablePagination.svelte';

	export let plugins: Plugin[];
	export let columns: Column[];
	export let showControls: TableControls = {
		search: true,
		toggles: false,
		categoryFilter: false,
		tags: false
	};
	export let visibleIds: Set<string> = new Set();
	export let onToggleVisibility: ((id: string) => void) | undefined = undefined;
	export let getPluginColor: ((plugin: Plugin) => string) | undefined = undefined;
	export let loading: LoadingStateInfo = { state: 'idle', isLoading: false };
	export let events: TableEvents = {};
	export let mode: 'directory' | 'category' = 'directory';
	export let filterOptions: FilterOptions | undefined = undefined;
	export let activeFilters: FilterConfig | undefined = {
		search: '',
		category: '',
		tags: []
	};
	export let pagination: PaginationState | undefined = undefined;
	export let useServerSort = false;

	const table = createTableStore();
	let isSorting = false;

	function handleSearch(event: CustomEvent<string>) {
		const newFilters = {
			...activeFilters,
			search: event.detail
		};
		events.onFilter?.(newFilters);
	}

	async function handleSort(column: Column) {
		if (!column.sortable) return;
		isSorting = true;
		try {
			if (!useServerSort) {
				table.toggleSort(column.key);
			}
			events.onSort?.(column.key);
			await tick();
		} catch (error) {
			events.onError?.(error as Error);
		} finally {
			isSorting = false;
		}
	}

	$: filteredPlugins = filterPlugins(plugins, activeFilters);
	$: {
		sortedPlugins = useServerSort ? plugins : table.sort(filteredPlugins);
	}

	let sortedPlugins: Plugin[] = plugins;
</script>

<div class="space-y-4">
	<div class="mb-4 flex items-center gap-4">
		{#if showControls.search}
			<div class="flex-1">
				<SearchInput
					placeholder="Search plugins..."
					value={activeFilters?.search}
					on:search={handleSearch}
				/>
			</div>
		{/if}
	</div>

	<div class="relative -mx-4">
		{#if loading.state === 'loading' || loading.isLoading}
			<div class="absolute inset-0 flex items-center justify-center bg-background/50">
				<div class="text-sm text-muted-foreground">
					{#if plugins.length === 0}
						No plugins found
					{:else}
						Loading...
					{/if}
				</div>
			</div>
		{/if}

		<table class="w-full table-fixed caption-bottom text-sm">
			<TableHeader
				{columns}
				tableState={$table}
				{isSorting}
				onSort={handleSort}
				activeSort={useServerSort
					? {
							key: activeFilters?.sort || (activeFilters?.search ? '' : 'week'),
							direction: activeFilters?.direction || 'desc'
						}
					: undefined}
			/>
			{#if loading.state === 'error'}
				<tbody>
					<tr>
						<td colspan={columns.length} class="p-4 text-center text-destructive">
							{loading.error || 'An error occurred'}
						</td>
					</tr>
				</tbody>
			{:else if sortedPlugins.length === 0}
				<tbody>
					<tr>
						<td colspan={columns.length} class="p-4 text-center text-muted-foreground">
							No plugins found
						</td>
					</tr>
				</tbody>
			{:else}
				<tbody>
					{#each sortedPlugins as plugin, i (plugin.id)}
						<TableRow
							{plugin}
							{columns}
							helpers={{
								visibleIds,
								onToggleVisibility: (id) => onToggleVisibility?.(id),
								getPluginColor: (p) => getPluginColor?.(p) ?? '',
								index: i
							}}
						/>
					{/each}
				</tbody>
			{/if}
		</table>

		{#if pagination}
			<div class="border-t">
				<TablePagination {pagination} onPageChange={(page) => events.onPageChange?.(page)} />
			</div>
		{/if}
	</div>
</div>
