<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import type { ComponentProps } from 'svelte';
	import { page } from '$app/stores';
	import PluginDirectory from '$lib/components/observatory/PluginDirectory/PluginDirectory.svelte';
	import type { CountedSubcategory } from '$lib/subcategories';
	import { browser } from '$app/environment';
	import type { MatchKind } from '$lib/search';
	import { hiddenFilters } from '$lib/search/list-address';
	import PluginSky from './PluginSky.svelte';

	export let data: {
		items: any[];
		total: number;
		currentPage: number;
		totalPages: number;
		itemsPerPage: number;
		allCategories: Array<{ id: string; name: string }>;
		subcategories: CountedSubcategory[];
		dataDate: string;
		picture: ComponentProps<PluginSky>['picture'] | null;
		matchKind: MatchKind | undefined;
	};

	// Typed searches come after the # in the address, so the server learns of them here
	let found: typeof data | null = null;
	let failed = false;
	let latest = '';
	$: if (browser) find(hiddenFilters($page.url)?.toString() ?? '');

	async function find(filters: string) {
		if (filters === latest) return;
		latest = filters;
		failed = false;
		if (!filters) {
			found = null;
			return;
		}
		try {
			const response = await fetch('/api/plugins', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ filters })
			});
			if (!response.ok) throw new Error();
			const list = await response.json();
			if (filters === latest) found = list;
		} catch {
			if (filters === latest) failed = true;
		}
	}

	$: shown = found ?? data;
	$: category = data.allCategories.find(({ id }) => id === $page.url.searchParams.get('category'));
	$: subcategory = data.subcategories.find(
		({ id }) => id === $page.url.searchParams.get('subcategory')
	);

	// Words that are typed don't change the picture, so it keeps the category it last had
	let sky: { picture: typeof data.picture; category: string | undefined } | null = null;
	$: if (!(browser && hiddenFilters($page.url))) {
		sky = { picture: data.picture, category: subcategory?.name ?? category?.name };
	}

	const schemaLd = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: 'Obsidian plugins directory',
		description:
			'Complete directory of Obsidian plugins. Browse, search, and analyze all available plugins with download statistics and trends.',
		mainEntity: {
			'@type': 'ItemList',
			name: 'Obsidian plugins',
			description:
				'Comprehensive list of all available Obsidian plugins with analytics and statistics.',
			numberOfItems: data.items.length,
			itemListElement: data.items.slice(0, 10).map((plugin, index) => ({
				'@type': 'ListItem',
				position: index + 1,
				item: {
					'@type': 'SoftwareApplication',
					name: plugin.name,
					description: plugin.description,
					url: `https://observatory.md/plugins/${plugin.id}`,
					downloadCount: plugin.downloads
				}
			}))
		},
		dateModified: new Date().toISOString().split('T')[0]
	};

	const schemaString = JSON.stringify(schemaLd);
</script>

<PageMeta
	title="Obsidian plugins: the full list, with downloads | Observatory"
	preview="The full list of Obsidian plugins"
	description="Every Obsidian plugin in one place, with its downloads, growth and versions. Search by name or by what you want to do."
	path="/plugins"
/>
<svelte:head>
	<meta
		name="keywords"
		content="Obsidian plugins, plugin directory, plugin search, plugin analytics, download statistics, plugin discovery, Obsidian extensions"
	/>
	{@html `<script type="application/ld+json">${schemaString}</script>`}
</svelte:head>

<div class="pb-6">
	<div class="container">
		<div class="pt-8">
			<h1 class="text-3xl font-bold tracking-tight mb-6">Obsidian plugins</h1>
			<PluginDirectory data={shown} {failed}>
				{#if sky?.picture?.shown}
					{#key sky.category}
						<PluginSky picture={sky.picture} category={sky.category} />
					{/key}
				{/if}
			</PluginDirectory>

			<h2 class="mb-3 mt-10 text-xl font-semibold">Full lists by category</h2>
			<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
				{#each data.allCategories as category}
					<li>
						<a href="/categories/{category.id}/all" class="text-link"
							>{category.name}</a
						>
					</li>
				{/each}
			</ul>
			<p class="mt-4 text-sm">
				<a href="/departed" class="text-link"
					>Plugins that have left Obsidian's list</a
				>
			</p>
		</div>
	</div>
</div>
