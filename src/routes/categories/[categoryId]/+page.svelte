<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';
	import CategoryPluginsTable from '$lib/components/observatory/CategoryPluginsTable/CategoryPluginsTable.svelte';
	import LeadersReplay from '$lib/components/observatory/LeadersReplay/LeadersReplay.svelte';
	import PluginTrends from '$lib/components/observatory/PluginTrends/PluginTrends.svelte';
	import WhatSetsThemApart from '$lib/components/observatory/TwoByTwo/WhatSetsThemApart.svelte';
	import { BaseStats } from '$lib/components/observatory/shared/BaseStats';
	import CategoryNav from '$lib/components/observatory/shared/CategoryNav/CategoryNav.svelte';
	import { pluginStore } from '$lib/components/observatory/CategoryPluginsTable/stores/pluginStore';
	import { createChartSelection } from '$lib/components/observatory/CategoryPluginsTable/stores/chartSelection';

	import SubcategoryFilter from '$lib/components/observatory/shared/SubcategoryFilter.svelte';
	import { SUBCATEGORY_PARAM, subcategoryLink, subcategoryTableLink } from '$lib/subcategories';
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { askedOf } from '$lib/share';
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';

	export let data;

	// A link can name any plugin in the category, and the page starts with only the largest ones
	onMount(() => {
		const asked = askedOf('trends')?.with;
		if (!asked) return;
		let rest: Promise<void> | undefined;
		selection.restore(asked.split(','), async (id) => {
			const inTop = topPlugins.find((plugin) => plugin.id === id);
			if (inTop) return inTop.name;
			await (rest ??= pluginStore.loadRemaining());
			return get(pluginStore).remainingPlugins?.find((plugin) => plugin.id === id)?.name;
		});
	});

	$: ({ category, categoryCards, allCategories, topPlugins, trends, replay, subcategories, twoByTwos } =
		data);
	$: pluginStore.initialize(category.id, topPlugins);

	// The page is built in advance, so only the browser knows the address
	$: chosenId = browser ? $page.url.searchParams.get(SUBCATEGORY_PARAM) : null;
	$: subcategory = subcategories.find(({ id }) => id === chosenId);
	let searching = false;
	$: if (subcategory || (searching && category)) pluginStore.loadRemaining();

	function chooseSubcategory(id: string) {
		goto(id ? subcategoryTableLink({ id, category: category.id }) : `/categories/${category.id}`, {
			noScroll: true,
			keepFocus: true
		});
	}

	$: selection = createChartSelection(category.id, trends);
	$: ({ range, picked, pickedColors, message } = selection);
	$: colors = $picked ? $pickedColors : selection.ofLeaders;
	$: shownIds = $picked?.map(({ id }) => id) ?? trends.leaders[$range];
	$: chartColors = new Map(shownIds.map((id) => [id, colors.get(id) ?? 0]));

	function toggleInChart(id: string) {
		const plugin = plugins.find((p) => p.id === id);
		if (plugin) selection.toggle(plugin);
	}

	$: loaded = $pluginStore.remainingPlugins
		? [...topPlugins, ...$pluginStore.remainingPlugins]
		: topPlugins;
	$: plugins = subcategory
		? loaded.filter(({ subcategories }) => subcategories.includes(subcategory.id))
		: $pluginStore.showingAll || searching
			? loaded
			: topPlugins;

	$: schemaLd = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: `${category?.name || 'Category'} plugins | Observatory`,
		description: `Analytics and insights for ${category?.name || 'Obsidian'} plugins in Obsidian. Track downloads, discover trends, and explore plugin usage patterns.`,
		url: `https://observatory.md/categories/${category?.id}`,
		author: {
			'@type': 'Organization',
			name: 'System 3'
		},
		mainEntity: {
			'@type': 'Dataset',
			name: `${category?.name} Plugin Statistics`,
			description: `Download statistics and trends for ${category?.pluginCount} plugins in the ${category?.name} category`,
			creator: {
				'@type': 'Organization',
				name: 'System 3'
			}
		},
		itemListElement: topPlugins.map((plugin: any) => ({
			'@type': 'SoftwareApplication',
			name: plugin.name,
			description: plugin.description,
			url: `https://observatory.md/plugins/${plugin.id}`,
			downloadCount: plugin.totalDownloads
		}))
	};

	$: schemaString = JSON.stringify(schemaLd);
</script>

<PageMeta
	title="Obsidian plugins for {category?.name || 'everything'} | Observatory"
	description="Compare {category?.pluginCount.toLocaleString('en-US')} Obsidian plugins for {category?.name || 'everything'}: which are downloaded most, which are growing, and what each kind does."
	path="/categories/{category?.id}"
/>
<svelte:head>
	{@html `<script type="application/ld+json">${schemaString}</script>`}
</svelte:head>

<div class="pb-6">
	<div class="container">
		<div class="pt-8">
			<h1 class="text-3xl font-bold tracking-tight">{category?.name || 'Category'}</h1>
			<div class="mb-6 mt-2 max-w-3xl space-y-1 text-sm text-muted-foreground">
				<p>{category.description}</p>
				{#if category.alsoListedCount}
					<p>
						A plugin can be listed in up to three categories, and {category.alsoListedCount} of these
						{category.pluginCount.toLocaleString('en-US')} have a different main one. Each plugin counts in
						full in every category that lists it.
					</p>
				{/if}
				{#if category.id === 'collaboration-teamwork'}
					<p>
						<a href="https://system3.md" class="underline hover:text-foreground">System 3</a> makes both
						Observatory and Relay.
					</p>
				{/if}
			</div>
			<CategoryNav categories={allCategories} />

			{#if subcategories.length}
				<nav class="mb-8" aria-label="Subcategories of {category.name}">
					<ul class="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
						{#each subcategories as { id, name, description, count } (id)}
							<li class="link-card py-2 sm:py-3">
								<div class="flex items-baseline justify-between gap-3">
									<a
										href={subcategoryLink({ id, category: category.id })}
										class="text-link cover-link font-medium">{name}</a
									>
									<span class="text-sm tabular-nums text-muted-foreground">
										{count.toLocaleString('en-US')}<span class="sr-only"> plugins</span>
									</span>
								</div>
								<p class="mt-1 hidden text-sm text-muted-foreground sm:block">{description}</p>
							</li>
						{/each}
					</ul>
				</nav>
			{/if}

			<BaseStats cards={categoryCards} columns={2} />

			<div class="mt-12 space-y-4">
				{#key category.id}
					<PluginTrends
						title="Most downloaded in {category.name}"
						shareOf="this category"
						{trends}
						{colors}
						bind:picked={$picked}
						bind:range={$range}
					/>
				{/key}

				{#each twoByTwos as twoByTwo (twoByTwo.title)}
					<div class="pb-4 pt-12">
						<WhatSetsThemApart data={twoByTwo} />
					</div>
				{/each}

				<div id="plugins" class="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 pt-8">
					<h2 class="text-xl font-semibold">{subcategory?.name ?? `Plugins in ${category.name}`}</h2>
					{#if subcategories.length}
						<SubcategoryFilter
							{subcategories}
							value={subcategory?.id}
							on:select={(event) => chooseSubcategory(event.detail)}
						/>
					{/if}
				</div>
				<p class="text-sm text-muted-foreground">
					{#if subcategory}
						{subcategory.description}
						<a class="text-link" href={subcategoryLink({ id: subcategory.id, category: category.id })}
							>What they do and how to choose</a
						>.
					{/if}
					Use the switch beside a plugin to add it to the chart above or take it off.
				</p>
				{#if $message}
					<p class="text-sm font-medium" role="status">{$message}</p>
				{/if}
				<CategoryPluginsTable
					{plugins}
					{chartColors}
					onToggleVisibility={toggleInChart}
					showingAll={$pluginStore.showingAll}
					isLoading={$pluginStore.isLoading}
					loadError={$pluginStore.error}
					totalCount={subcategory?.count ?? category.pluginCount}
					onToggleShowAll={pluginStore.toggleShowAll}
					bind:searching
				/>

				<div class="pt-8">
					{#key category.id}
						<LeadersReplay
							title="The top plugins in {category.name} over time"
							source={category.id}
							opening={replay}
						/>
					{/key}
				</div>

				<p class="text-sm">
					<a href="/categories/{category.id}/all" class="underline hover:text-foreground">
						List of all {category.name} plugins
					</a>
				</p>
				<section class="max-w-2xl pt-8">
					<h2 class="mb-3 text-xl font-semibold">Looking for something else?</h2>
					{#key category.id}
						<SearchOrAsk id="category-search" />
					{/key}
				</section>
			</div>
		</div>
	</div>
</div>
