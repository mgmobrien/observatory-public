<script lang="ts">
	import { OUR_PLUGINS } from '$lib/our-plugins';
	import type { ShareChoice } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import Bands from '$lib/components/observatory/Subcategory/Bands.svelte';
	import Choices from '$lib/components/observatory/Subcategory/Choices.svelte';
	import News from '$lib/components/observatory/Subcategory/News.svelte';
	import PluginCard from '$lib/components/observatory/Subcategory/PluginCard.svelte';
	import PluginList from '$lib/components/observatory/Subcategory/PluginList.svelte';
	import Siblings from '$lib/components/observatory/Subcategory/Siblings.svelte';
	import WhatSetsThemApart from '$lib/components/observatory/TwoByTwo/WhatSetsThemApart.svelte';
	import Words from '$lib/components/observatory/Subcategory/Words.svelte';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';
	import { formatCount, formatDate, longDate } from '$lib/downloads/axis';

	let bandsChoice: ShareChoice = {};
	export let data;

	/** Few enough to put side by side in place of a list */
	const FEW = 6;

	const moreOrFewer = (change: number) => {
		const percent = Math.round(change * 100);
		return percent ? `${formatCount(Math.abs(percent))}% ${percent > 0 ? 'more' : 'fewer'}` : 'about as many';
	};

	$: ({ category, subcategory, dataDate, plugins, siblings } = data);
	/** Plugins from the company behind this site, which the page says */
	$: ours = plugins.filter(({ id }) => OUR_PLUGINS.includes(id));
	$: address = `https://observatory.md/categories/${category.id}/${subcategory.id}`;
	$: ({ title, guide } = data);
	$: leaders = new Intl.ListFormat('en').format(plugins.slice(0, 3).map(({ name }) => name));
	$: summary = `${subcategory.description} ${formatCount(data.count)} Obsidian plugin${data.count === 1 ? '' : 's'}, led by ${leaders}, with this week's downloads and what changed.`;
	// A plugin's name must not be able to end the script tag
	$: schema = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: `${subcategory.name}: Obsidian plugins`,
		description: summary,
		url: address,
		dateModified: dataDate,
		mainEntity: {
			'@type': 'ItemList',
			numberOfItems: data.count,
			itemListElement: plugins.slice(0, 20).map(({ id, name }, i) => ({
				'@type': 'ListItem',
				position: i + 1,
				name,
				url: `https://observatory.md/plugins/${id}`
			}))
		}
	}).replace(/</g, '\\u003c');
</script>

<PageMeta {title} description={summary} path={new URL(address).pathname} />
<svelte:head>
	<link rel="alternate" type="text/markdown" href="{address}.md" />
	{@html `<script type="application/ld+json">${schema}</script>`}
</svelte:head>

{#key subcategory.id}
	<div class="container pb-12 pt-8">
		<header>
			<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
				{subcategory.name}
			</h1>
			<p class="mt-2 text-pretty text-lg text-muted-foreground">{subcategory.description}</p>
			<p class="mt-3 max-w-3xl text-pretty text-lg"><Words text={data.opening} /></p>
			<p class="mt-1 text-sm text-muted-foreground">
				{formatCount(data.count)} plugin{data.count === 1 ? '' : 's'} in
				<a class="text-link" href="/categories/{category.id}">{category.name}</a>{data.change === null
					? ', counted through'
					: `, with ${moreOrFewer(data.change)} downloads in the week to`}
				<time datetime={dataDate}>{longDate(dataDate)}</time>{data.change === null
					? ''
					: Math.round(data.change * 100)
						? ' than in the week before'
						: ' as in the week before'}
			</p>
			{#if guide}
				<p class="mt-3">
					Our guide helps you choose:
					<a class="text-link font-semibold" href="/guides/{guide.slug}">{guide.title}</a>
				</p>
			{/if}
			{#if ours.length}
				<p class="mt-1 text-sm text-muted-foreground">
					<a class="text-link" href="https://system3.md">System 3</a> makes Observatory and also
					{new Intl.ListFormat('en').format(ours.map(({ name }) => name))}. Every plugin here is
					counted by the same rules.
				</p>
			{/if}
		</header>

		{#if data.bands}
			<section class="mt-6" aria-label="Downloads of the largest plugins">
				<div class="mb-2 flex justify-end"><ShareButton chart="bands" choice={bandsChoice} /></div>
				<Bands bands={data.bands} {plugins} {dataDate} bind:choice={bandsChoice} />
			</section>
		{/if}

		{#if data.about || data.choices.length}
			<section class="mt-14" aria-labelledby="choose-title">
				<h2 id="choose-title" class="text-2xl font-semibold tracking-tight">
					{data.choices.length ? 'What do you want to do?' : 'What these plugins do'}
				</h2>
				{#if data.about}<p class="mb-5 mt-3 max-w-3xl text-pretty">{data.about}</p>{/if}
				{#if data.choices.length}
					<Choices choices={data.choices} {plugins} guests={data.guests} {dataDate} />
				{/if}
			</section>
		{/if}

		{#if data.twoByTwo}
			<div class="mt-14"><WhatSetsThemApart data={data.twoByTwo} /></div>
		{/if}

		{#if data.news.length || data.note}
			<section class="mt-14" aria-labelledby="news-title">
				<h2 id="news-title" class="text-2xl font-semibold tracking-tight">What’s been going on</h2>
				{#if data.note}
					<p class="mt-3 max-w-3xl text-pretty text-lg"><Words text={data.note.text} /></p>
					<p class="mt-1 text-sm text-muted-foreground">
						About the week to {formatDate(data.note.end, { month: 'long', day: 'numeric' })}
					</p>
				{/if}
				<p class="mb-3 mt-5 text-sm text-muted-foreground">
					The charts show each plugin’s weekly downloads over the last three months.
				</p>
				<News news={data.news} {dataDate} />
			</section>
		{/if}

		<section class="mt-14" aria-labelledby="all-title">
			<h2 id="all-title" class="mb-4 text-2xl font-semibold tracking-tight">
				{data.count === 1
					? 'The only plugin here'
					: data.count === 2
						? 'Both plugins'
						: `All ${formatCount(data.count)} plugins`}
			</h2>
			{#if data.count <= FEW}
				<ul class="grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each plugins as plugin (plugin.id)}<li class="min-w-0">
							<PluginCard {plugin} {dataDate} />
						</li>{/each}
				</ul>
			{:else}
				<PluginList {plugins} {dataDate} />
			{/if}
			<p class="mt-3 text-xs text-muted-foreground">
				A plugin that does several things counts in full in each place it is listed. Obsidian counts
				updates as downloads, so a plugin that releases often climbs higher than one that doesn’t.
			</p>
		</section>

		{#if siblings.length}
			<section class="mt-14" aria-labelledby="more-title">
				<h2 id="more-title" class="text-2xl font-semibold tracking-tight">
					More in {category.name}
				</h2>
				<p class="mb-4 mt-1 text-sm text-muted-foreground">
					The colors show how the largest plugins shared each week’s downloads over the last six
					months.
				</p>
				<Siblings cards={siblings} categoryId={category.id} {dataDate} />
			</section>
		{/if}

		<section class="mt-14 max-w-2xl">
			<h2 class="mb-3 text-xl font-semibold">Looking for something else?</h2>
			<SearchOrAsk id="subcategory-search" />
		</section>
	</div>
{/key}
