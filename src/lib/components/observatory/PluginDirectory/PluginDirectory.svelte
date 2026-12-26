<script lang="ts">
	import { goto } from '$app/navigation';
	import { browser } from '$app/environment';
	import BaseTable from '../shared/BaseTable/BaseTable.svelte';
	import CategoryFilter from '../shared/BaseTable/components/TableControls/CategoryFilter.svelte';
	import SubcategoryFilter from '../shared/SubcategoryFilter.svelte';
	import type { CountedSubcategory } from '$lib/subcategories';
	import { Input } from '$lib/components/ui/input';
	import { defaultColumns } from './config/columns';
	import type { Plugin } from './types';
	import type { FilterConfig } from '../shared/BaseTable/types/filterConfig';
	import { page } from '$app/stores';
	import type { MatchKind } from '$lib/search';
	import { MATCH_NOTES } from '$lib/search/api';
	import AgentAnswer from '$lib/answers/AgentAnswer.svelte';
	import { BY_US, isOurs } from '$lib/answers/api';
	import { createAsker } from '$lib/answers/ask';
	import { afterUpdate, beforeUpdate, onDestroy, tick } from 'svelte';
	import { createSearchRecorder } from '$lib/search/record';
	import { hiddenFilters, listAddress } from '$lib/search/list-address';
	import debounce from 'lodash-es/debounce';
	import Dome from '$lib/components/site/Dome.svelte';

	export let data = {
		items: [] as Plugin[],
		total: 0,
		currentPage: 1,
		totalPages: 1,
		itemsPerPage: 50,
		allCategories: [] as Array<{ id: string; name: string }>,
		subcategories: [] as CountedSubcategory[],
		matchKind: undefined as MatchKind | undefined
	};

	let loading = {
		state: 'loading' as const,
		isLoading: true
	};

	$: {
		// Update loading state when data changes
		if (data.items?.length || data.total === 0) {
			loading = { state: 'idle', isLoading: false };
		}
	}

	// Configure filter options using all categories from server
	$: filterOptions = {
		categories: data.allCategories
	};

	/** Whether the last search failed */
	export let failed = false;

	$: params = (browser && hiddenFilters($page.url)) || $page.url.searchParams;
	$: activeFilters = {
		search: params.get('search') ?? '',
		category: params.get('category') ?? '',
		subcategory: params.get('subcategory') ?? '',
		// Without a chosen column, search results are ordered by how well they match
		sort: params.get('sort') ?? '',
		direction: params.get('direction') ?? 'desc'
	};

	let searchInput = '';
	let bar: HTMLElement;

	// A link to a search opens on its results, without the picture above them. The picture stays
	// for a search typed here, because the box would jump away from under the typing otherwise.
	let openedWithSearch = false;
	let ownAddress = '';
	$: arrive($page.url);

	function arrive(url: URL) {
		if (browser && url.pathname + url.search + url.hash === ownAddress) return;
		const search = ((browser && hiddenFilters(url)) || url.searchParams).get('search') ?? '';
		ownAddress = '';
		openedWithSearch = !!search.trim();
		if (browser) searchInput = search;
	}

	// The picture of a category can be higher or lower than the last one, and the box stays put
	let top: number | undefined;
	beforeUpdate(() => (top ??= ownAddress ? bar?.getBoundingClientRect().top : undefined));
	afterUpdate(async () => {
		// The picture draws itself once more after it has measured its own width
		await tick();
		if (top === undefined || !bar) return;
		const moved = bar.getBoundingClientRect().top - top;
		top = undefined;
		if (Math.abs(moved) > 1 && !openedWithSearch) window.scrollBy(0, moved);
	});

	let searchInputRef: HTMLInputElement;
	let isSearching = false;

	// Only what is typed here. Words that arrive in the address were already saved where they were typed.
	const asker = createAsker();
	const recorder = createSearchRecorder(asker);
	let isWritten = false;
	if (browser) {
		onDestroy(() => {
			recorder.finish();
			asker.clear();
		});
	}

	/** Whether the results may not fit, so that an answer from the Observatory agent helps */
	$: isPoor =
		!!activeFilters.search &&
		!!data.matchKind &&
		(!data.total || data.matchKind === 'weak' || data.matchKind === 'some');
	$: startAgain(activeFilters.search);

	function startAgain(_search: string) {
		if (browser) asker.clear();
	}

	const debouncedSearch = debounce((value: string) => {
		if (browser) {
			isSearching = true;
			updateURL({ ...activeFilters, search: value, page: 1 }).finally(() => {
				isSearching = false;
				if (value.trim().length > 1) recorder.saw(value);
				else recorder.cleared();
				if (searchInputRef) {
					searchInputRef.focus();
				}
			});
		}
	}, 300);

	function handleSearch(e: Event) {
		const value = (e.target as HTMLInputElement).value;
		if (browser) {
			searchInput = value;
			searchInputRef = e.target as HTMLInputElement;
			debouncedSearch(value);
		}
	}

	function updateURL(updates: Partial<typeof activeFilters & { page: number }>) {
		if (!browser) return;

		loading = { state: 'loading', isLoading: true };

		ownAddress = listAddress({ ...activeFilters, page: data.currentPage, ...updates });
		return goto(ownAddress, {
			replaceState: true,
			noScroll: true,
			keepFocus: true
		})
			.then(() => {
				loading = { state: 'idle', isLoading: false };
			})
			.catch((error) => {
				console.error('Error fetching data:', error);
				loading = { state: 'error', isLoading: false };
			});
	}

	const tableEvents = {
		onSort: (column: string) => {
			const newDirection =
				activeFilters.sort === column && activeFilters.direction === 'asc' ? 'desc' : 'asc';
			updateURL({ sort: column, direction: newDirection, page: 1 });
		},
		onFilter: (filters: FilterConfig) => {
			updateURL({ ...filters, page: 1 });
		},
		onPageChange: (page: number) => {
			updateURL({ page });
		},
		onError: (error: Error) => {
			console.error('Table error:', error);
			loading = { state: 'error', isLoading: false };
		}
	};
</script>

<svelte:window on:pagehide={recorder.finish} />

<div class="space-y-4">
	{#if !openedWithSearch}
		<slot />
	{/if}

	<div bind:this={bar} class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
		<div class="sm:flex-1">
			<Input
				type="search"
				placeholder="Search plugins..."
				value={searchInput}
				on:input={handleSearch}
				on:blur={() => isPoor || recorder.finish()}
				class={isSearching ? 'opacity-75' : ''}
			/>
		</div>

		<CategoryFilter
			categories={filterOptions.categories || []}
			value={activeFilters.category}
			on:select={(e) =>
				tableEvents.onFilter?.({ ...activeFilters, category: e.detail, subcategory: '' })}
		/>
		{#if data.subcategories.length}
			<SubcategoryFilter
				subcategories={data.subcategories}
				value={activeFilters.subcategory}
				on:select={(e) => tableEvents.onFilter?.({ ...activeFilters, subcategory: e.detail })}
			/>
		{/if}
	</div>

	{#if failed}
		<p class="text-sm text-destructive" role="alert">
			Search isn't working right now, so please try again in a few minutes.
		</p>
	{/if}

	{#if data.matchKind && data.total && MATCH_NOTES[data.matchKind]}
		<p class="text-sm text-muted-foreground" role="status">{MATCH_NOTES[data.matchKind]}</p>
	{/if}

	<!-- While a search loads, the list and its note are still those of the last one -->
	{#if isPoor}
		<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
		<div
			class="pane max-w-2xl overflow-hidden"
			on:click={(event) => recorder.pressed(event)}
			on:auxclick={(event) => recorder.pressed(event)}
		>
			{#if $asker.status === 'idle'}
				<div class="flex flex-wrap items-center justify-between gap-3 p-4">
					<div class="text-sm">
						<p>{data.total ? 'Not what you need?' : 'No results.'}</p>
						<p class="text-muted-foreground">
							You or your AI agent can
							<a href="/requests" class="text-link">tell us what is missing</a>.
						</p>
					</div>
					<button
						type="button"
						class="link-button link-button-main"
						on:click={() => recorder.ask(activeFilters.search)}
					>
						<Dome class="h-4 w-4" aria-hidden="true" /> Ask the Observatory agent
					</button>
				</div>
			{:else}
				<AgentAnswer
					state={$asker}
					hasResults={data.total > 0}
					bind:isWritten
					on:retry={() => recorder.ask(activeFilters.search)}
				/>
				{#if $asker.answer && isWritten}
					<ul class="space-y-2 px-4 pb-4 text-sm">
						{#each $asker.answer.links as { href, name, why } (href)}
							<li>
								<a {href} class="text-link font-semibold">{name}</a>
								{#if isOurs({ href })}<span class="text-muted-foreground">{BY_US}</span>{/if}
								<span class="block text-muted-foreground">{why}</span>
							</li>
						{/each}
					</ul>
				{/if}
			{/if}
		</div>
	{/if}

	<BaseTable
		plugins={data.items}
		columns={defaultColumns}
		{loading}
		{filterOptions}
		{activeFilters}
		events={tableEvents}
		useServerSort={true}
		pagination={{
			currentPage: data.currentPage,
			totalPages: data.totalPages,
			totalItems: data.total,
			itemsPerPage: data.itemsPerPage
		}}
		showControls={{
			search: false,
			categoryFilter: false,
			tags: false
		}}
	/>
</div>
