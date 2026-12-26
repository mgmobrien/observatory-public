<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import HomeExplorer from '$lib/components/observatory/HomeExplorer/HomeExplorer.svelte';
	import HomeNews from '$lib/components/observatory/HomeExplorer/HomeNews.svelte';
	import InUse from '$lib/components/observatory/InUse/InUse.svelte';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';
	import { formatCount, formatDate } from '$lib/downloads/axis';

	export let data;

	$: ({ home, pluginCount, categoryCount } = data);
	$: added = data.week.weeks[data.week.weeks.length - 1].added ?? 0;

	const schemaLd = {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: 'Observatory',
		applicationCategory: 'AnalyticsTool',
		description:
			'Analytics and insights dashboard for the Obsidian plugin ecosystem. Track plugin growth, adoption patterns, and ecosystem trends.',
		operatingSystem: 'Any',
		offers: {
			'@type': 'Offer',
			price: '0',
			priceCurrency: 'USD'
		},
		author: {
			'@type': 'Organization',
			name: 'System 3'
		},
		keywords:
			'Obsidian, plugins, analytics, data visualization, developer tools, ecosystem analysis',
		url: 'https://observatory.md'
	};

	const schemaString = JSON.stringify(schemaLd);
</script>

<PageMeta
	title="Obsidian plugin stats: downloads and trends | Observatory"
	description="See which Obsidian plugins people are downloading: the most downloaded, the fastest growing and the newest, in every category. Updated daily."
	path="/"
/>
<svelte:head>
	<meta
		name="keywords"
		content="Obsidian plugins, plugin analytics, ecosystem analysis, download trends, plugin discovery, developer tools"
	/>
	{@html `<script type="application/ld+json">${schemaString}</script>`}
</svelte:head>

<div class="container pb-6">
	<div class="grid grid-cols-1 items-end gap-x-12 gap-y-5 pb-7 pt-8 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
		<div>
			<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
				Which Obsidian plugins are people downloading?
			</h1>
			<p class="mt-2 text-muted-foreground">
				Daily numbers for {formatCount(pluginCount)} plugins in {categoryCount} categories, counted through
				<time datetime={home.dataDate}
					>{formatDate(home.dataDate, { month: 'long', day: 'numeric' })}</time
				>.
			</p>
			<p class="mt-1"><a class="text-link font-medium" href="/this-week">See what changed this week</a></p>
		</div>
		<SearchOrAsk id="home-search" floating />
	</div>

	<HomeExplorer opening={home.opening} categories={home.categories} />

	<InUse data={home.inUse} />

	<div class="mt-16"><HomeNews {home} {added} /></div>

	<p class="mt-12 max-w-4xl text-sm text-muted-foreground">
		Since our records began, the most downloaded plugins are {#each home.allTime as { id, name, downloads }, i (id)}{i
				? i === home.allTime.length - 1
					? ' and '
					: ', '
				: ''}<a class="text-link" href="/plugins/{id}">{name}</a> ({formatCount(downloads)}){/each}. Obsidian
		counts every download, updates included, so these are not the number of people using a plugin. The same
		numbers are there <a class="text-link" href="/data">as JSON and Markdown</a>.
	</p>
</div>
