<script lang="ts">
	// The end of a plugin's page: other plugins to look at, and why
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onMount } from 'svelte';
	import { askedOf, listHidden, readHidden } from '$lib/share';
	import { formatCount, shortDate } from '$lib/downloads/axis';
	import { changeTone, percentText } from '$lib/downloads/change';
	import { guides } from '$lib/guides/guides';
	import type { NextPlugin, NextPlugins } from '$lib/next-plugins';
	import Treemap from '$lib/downloads/Treemap.svelte';
	import TwoByTwoChart from '$lib/downloads/TwoByTwoChart.svelte';
	import { makerPath } from '$lib/makers';
	import CategoryMap from './CategoryMap.svelte';
	import FoundTogether from './FoundTogether.svelte';
	import PluginRow from './PluginRow.svelte';

	export let plugin: { id: string; name: string; category: string; categoryName?: string };
	export let next: NextPlugins;
	export let dataDate: string;

	$: ({ id, name, category, categoryName = category } = plugin);
	$: ({ together, namedBy, names, map, twoByTwo, rising, arrivals, similar, maker } = next);
	$: guide = guides.find(({ plugins }) => plugins.includes(id));
	$: both = rising.length > 0 && arrivals.length > 0;
	$: showMap = map.length >= 8 && map.some((dot) => dot.id === id);

	$: tiles = maker?.tiles?.map((tile) => {
		const { change } = tile;
		const own = tile.id === id;
		return {
			...tile,
			name: own ? `${tile.name} (this one)` : tile.name,
			note: formatCount(tile.value),
			detail: `${formatCount(tile.value)} downloads this week${
				change === null ? '' : `, ${percentText(change)} on the week before`
			}`,
			hint: 'Open its page',
			tone: changeTone(change),
			href: `/plugins/${tile.id}`
		};
	});

	/** What the reader switched off in the two charts that have a key */
	let togetherHidden = new Set<string>();
	let mapHidden = new Set<string>();
	onMount(() => {
		togetherHidden = readHidden(askedOf('together'));
		mapHidden = readHidden(askedOf('map'));
	});

	const perWeek = ({ week }: NextPlugin) =>
		week === null ? 'Not counted this week' : `${formatCount(week)} downloads this week`;
</script>

{#if together || namedBy.length || names.length}
	<section class="page-part" aria-labelledby="goes-with-title">
		<div class="flex items-start justify-between gap-4">
			<h2 id="goes-with-title" class="text-2xl font-semibold tracking-tight">Goes with {name}</h2>
			{#if together}<ShareButton chart="together" choice={{ hide: listHidden(togetherHidden) }} />{/if}
		</div>
		{#if together}
			<div class="mt-4"><FoundTogether {name} {together} bind:hidden={togetherHidden} /></div>
		{/if}
		{#if names.length}
			<h3 class="mt-8 text-lg font-semibold">
				Mentioned in {name}’s description
			</h3>
			<ul class="mt-3 grid gap-x-10 lg:grid-cols-2">
				{#each names as other (other.id)}
					<PluginRow plugin={other} {dataDate} note={perWeek(other)} />
				{/each}
			</ul>
		{/if}
		{#if namedBy.length}
			<h3 class="mt-8 text-lg font-semibold">
				{namedBy.length === 1 ? 'A plugin' : 'Plugins'} whose description mentions {name}
			</h3>
			<ul class="mt-3 grid gap-x-10 lg:grid-cols-2">
				{#each namedBy as other (other.id)}
					<PluginRow plugin={other} {dataDate} note={perWeek(other)} />
				{/each}
			</ul>
		{/if}
	</section>
{/if}

{#if twoByTwo}
	<section class="page-part" aria-labelledby="map-title">
		<div class="flex items-start justify-between gap-4">
			<h2 id="map-title" class="text-2xl font-semibold tracking-tight">
				Where {name} stands {twoByTwo.among ? `among ${twoByTwo.among}` : `in ${categoryName}`}
			</h2>
			<ShareButton chart="map" choice={{ hide: listHidden(mapHidden) }} />
		</div>
		<p class="mt-2 max-w-3xl">{name} {twoByTwo.stands}</p>
		<p class="mb-5 mt-2 max-w-3xl text-sm text-muted-foreground">
			{name} is circled among {twoByTwo.among ?? `the plugins of ${categoryName}`} here, by the two questions that set them
			apart. Each dot opens its plugin, and you can
			<a class="text-link" href="/categories/{twoByTwo.category}{twoByTwo.subcategory ? `/${twoByTwo.subcategory}` : ''}#{twoByTwo.anchor}">see how they were scored</a>.
		</p>
		{#key id}
			<TwoByTwoChart
				chart={twoByTwo}
				self={id}
				bind:hidden={mapHidden}
				label="{name} and other plugins, each with two scores from 1 to 10"
			/>
		{/key}
		{#if twoByTwo.plugins.some(({ id }) => id === 'system3-relay')}
			<p class="mt-4 text-sm text-muted-foreground">
				Relay is made by System 3, which also makes this site.
			</p>
		{/if}
	</section>
{:else if showMap}
	<section class="page-part" aria-labelledby="map-title">
		<div class="flex items-start justify-between gap-4">
			<h2 id="map-title" class="text-2xl font-semibold tracking-tight">
				Where {name} stands in {categoryName}
			</h2>
			<ShareButton chart="map" choice={{ hide: listHidden(mapHidden) }} />
		</div>
		<p class="mb-5 mt-1 max-w-3xl text-muted-foreground">
			Higher means more downloads this week, on a scale where each step multiplies, and further right
			means a more recent version. Besides the most downloaded plugins and the ones most like {name},
			there are some of every size. Each dot opens its plugin.
		</p>
		<div class="h-[30rem]">
			<CategoryMap {id} similar={similar.map(({ id }) => id)} {map} {categoryName} {dataDate} bind:hidden={mapHidden} />
		</div>
	</section>
{/if}

{#if rising.length || arrivals.length}
		<div class="page-part grid gap-x-14 gap-y-12" class:lg:grid-cols-2={both}>
		{#if rising.length}
			<section aria-labelledby="rising-title">
				<h2 id="rising-title" class="text-2xl font-semibold tracking-tight">
					Rising in {categoryName}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					The largest growth in downloads on the week before
				</p>
				<ul class="mt-4 grid gap-x-10" class:lg:grid-cols-3={!both}>
					{#each rising as other (other.id)}
						<PluginRow
							plugin={other}
							{dataDate}
							note="{percentText(other.change ?? 0)}, to {formatCount(other.week ?? 0)} this week"
						/>
					{/each}
				</ul>
			</section>
		{/if}
		{#if arrivals.length}
			<section aria-labelledby="arrivals-title">
				<h2 id="arrivals-title" class="text-2xl font-semibold tracking-tight">
					New in {categoryName}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					The most downloaded plugins of those that arrived in the last month
				</p>
				<ul class="mt-4 grid gap-x-10" class:lg:grid-cols-3={!both}>
					{#each arrivals as other (other.id)}
						<PluginRow
							plugin={other}
							{dataDate}
							note="{perWeek(other)}, first seen {shortDate(other.since)}"
						/>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}

{#if maker}
	<section class="page-part" aria-labelledby="maker-title">
		<div class="flex items-start justify-between gap-4">
			<h2 id="maker-title" class="text-2xl font-semibold tracking-tight">
				More by <a class="text-link" href={makerPath(maker.login)}>{maker.name}</a>
			</h2>
			{#if tiles}<ShareButton chart="maker" />{/if}
		</div>
		{#if tiles}
			<p class="mb-4 mt-1 max-w-3xl text-muted-foreground">
				{formatCount(maker.count)} plugins, sized by downloads this week. Green had more than the week
				before, orange had fewer, and gray is unchanged or unknown.
			</p>
			<Treemap label="Plugins by {maker.name}, by downloads this week" {tiles} shape="flat" />
		{:else}
			<ul class="mt-4 grid gap-x-10 lg:grid-cols-2">
				{#each maker.plugins as other (other.id)}
					<PluginRow plugin={other} {dataDate} note={perWeek(other)} />
				{/each}
			</ul>
		{/if}
	</section>
{/if}

<nav class="mt-12 flex flex-wrap gap-x-6 gap-y-1" aria-label="More plugins">
	{#if category}
		<a class="link-button link-button-main" href="/categories/{category}">See all of {categoryName}</a>
	{/if}
	{#if guide}
		<a class="link-button" href="/guides/{guide.slug}">Guide: {guide.title}</a>
	{/if}
	{#if maker}
		<a class="link-button" href={makerPath(maker.login)}>See everything by {maker.name}</a>
	{/if}
	<a class="link-button" href="/new">See this week's new plugins</a>
</nav>
