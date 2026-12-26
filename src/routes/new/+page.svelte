<script lang="ts">
	import LongList from '$lib/components/site/LongList.svelte';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import { onMount } from 'svelte';
	import { askedOf, listHidden, readHidden, type ShareChoice } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { formatCount, formatDate } from '$lib/downloads/axis';
	import type { NewPlugin } from '$lib/page-data';
	import { toDate, toDay } from '$lib/downloads/series';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import Treemap from '$lib/downloads/Treemap.svelte';
	import { TILE_TONES } from '$lib/downloads/tile-tones';
	import DownloadHistogram from './DownloadHistogram.svelte';
	import NewcomerLines from './NewcomerLines.svelte';
	import WeeklyArrivals from './WeeklyArrivals.svelte';

	export let data;

	/** What the reader changed on the charts */
	let leadersHidden = new Set<string>();
	let weeksChoice: ShareChoice = {};
	onMount(() => (leadersHidden = readHidden(askedOf('newcomers'))));

	/** How many of a day's plugins show at first */
	const SHOWN = 10;

	const day = (date: string) => formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' });
	const shortDay = (date: string) => formatDate(date, { month: 'long', day: 'numeric' });

	$: ({ plugins, start, dataDate, added, week, category, categories } = data);
	$: listed = category ? plugins.filter((plugin) => plugin.category?.id === category.id) : plugins;
	$: days = groupByDay(listed);
	$: leaders = plugins.filter(({ downloads }) => downloads > 0).slice(0, LINE_COLORS.length);
	// The newest arrivals have had no day to be downloaded in
	$: counted = plugins.filter(({ counts }) => counts.length > 1).map(({ downloads }) => downloads);
	$: middle = [...counted].sort((a, b) => a - b)[Math.floor(counted.length / 2)];
	$: tiles = categories.map((tile, i) => ({
		...tile,
		href: tile.id === category?.id ? '/new' : `/new?category=${tile.id}`,
		note: formatCount(tile.value),
		detail: `${formatCount(tile.value)} new ${tile.value === 1 ? 'plugin' : 'plugins'} this week`,
		hint: tile.id === category?.id ? 'Show all categories' : 'List only these',
		tone: `${TILE_TONES[i % TILE_TONES.length]} text-white ${category && tile.id !== category.id ? 'opacity-40' : ''}`
	}));

	function describeCount({ name, date, counts }: NewPlugin, index: number) {
		const count = counts[index];
		return {
			value:
				count === null ? 'No count' : `${formatCount(count)} ${count === 1 ? 'download' : 'downloads'} so far`,
			note: `By ${shortDay(toDate(toDay(date) + index))}`,
			hint: `Open ${name}`
		};
	}

	function groupByDay(plugins: NewPlugin[]) {
		const days = new Map<string, NewPlugin[]>();
		for (const plugin of plugins) days.set(plugin.date, [...(days.get(plugin.date) ?? []), plugin]);
		return [...days]
			.map(([date, list]): [string, NewPlugin[]] => [
				date,
				[...list].sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name))
			])
			.sort(([a], [b]) => b.localeCompare(a));
	}

	const title = 'New Obsidian plugins this week | Observatory';
	$: description = `${formatCount(plugins.length)} new plugins joined Obsidian's list from ${shortDay(start)} to ${shortDay(dataDate)}. See what they are for and which are downloaded most, updated daily.`;
</script>

<PageMeta {title} {description} path="/new" />

<div class="container pb-12 pt-10">
	<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		{formatCount(added ?? plugins.length)} new plugins joined Obsidian's list this week
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		They were first counted from <time datetime={start}>{shortDay(start)}</time> to
		<time datetime={dataDate}>{shortDay(dataDate)}</time>.
		{#if added !== null && added > plugins.length}
			{formatCount(plugins.length)} of them are listed below, because the others have already left the list or
			have no details yet.
		{/if}
	</p>

	<div class="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
		{#if leaders.length}
			<section aria-labelledby="leaders">
				<div class="flex items-start justify-between gap-4">
					<h2 id="leaders" class="text-2xl font-semibold tracking-tight">
						<a class="text-link" href="/plugins/{leaders[0].id}">{leaders[0].name}</a> leads the new plugins
					</h2>
					<ShareButton chart="newcomers" choice={{ hide: listHidden(leadersHidden) }} />
				</div>
				<p class="mb-5 mt-1 text-sm text-muted-foreground">
					Total downloads of the {leaders.length} most downloaded new plugins
				</p>
				<NewcomerLines plugins={leaders} bind:hidden={leadersHidden} />
			</section>
		{/if}
		{#if counted.length}
			<section aria-labelledby="spread">
				<div class="flex items-start justify-between gap-4">
					<h2 id="spread" class="text-2xl font-semibold tracking-tight">
						A typical new plugin has {formatCount(middle)} downloads
					</h2>
					<div class="flex shrink-0 items-center gap-1">
						<HelpTip
							notes={[
								'Plugins from the newest day are left out, because they have hardly been counted. The darkest column holds the typical plugin.'
							]}
						/>
						<ShareButton chart="spread" />
					</div>
				</div>
				<p class="mb-5 mt-1 text-sm text-muted-foreground">
					How many plugins have reached each number of downloads
				</p>
				<DownloadHistogram downloads={counted} />
			</section>
		{/if}
	</div>

	<section class="page-part scroll-mt-20" id="list" aria-labelledby="purpose">
		<div class="flex items-start justify-between gap-4">
			<h2 id="purpose" class="text-2xl font-semibold tracking-tight">
				{#if category}
					{formatCount(listed.length)} new in {category.name}
				{:else}
					What the new plugins are for
				{/if}
			</h2>
			{#if !category}<ShareButton chart="kinds" />{/if}
		</div>
		{#if category}
			<p class="mt-1 text-sm text-muted-foreground">
				<a class="text-link" href="/new" data-sveltekit-noscroll>Show all categories</a>, or bookmark this
				page to see what is new in this one.
			</p>
		{/if}
		<div class="mb-5"></div>
		<Treemap label="New plugins by category" {tiles} shape="flat" noscroll />
	</section>

	<nav class="page-part flex flex-wrap gap-x-6 gap-y-2" aria-label="Days">
		{#each days as [date, list] (date)}
			<a class="link-button" href="#{date}"
				>{shortDay(date)} <span class="text-muted-foreground">{formatCount(list.length)}</span></a
			>
		{/each}
	</nav>

	{#each days as [date, list] (date)}
		<section class="mt-10" aria-labelledby={date}>
			<h2 id={date} class="text-2xl font-semibold tracking-tight">{day(date)}</h2>
			<LongList count={list.length} limit={SHOWN} things="plugins">
			<ul class="mt-3 grid gap-x-8 md:grid-cols-2">
				{#each list as plugin, i (plugin.id)}
					<li class="flex items-center gap-4 border-b py-3" class:rest={i >= SHOWN}>
						<div class="min-w-0 flex-1">
						<a
							class="text-link font-semibold"
							data-new-plugin
							href="/plugins/{plugin.id}">{plugin.name}</a
						>
						<span class="text-sm text-muted-foreground">
							{#if plugin.author}by <MakerName name={plugin.author} maker={plugin.maker} />{/if}{#if plugin.category}{plugin.author
									? ', in '
									: 'in '}<a class="text-link" href="/categories/{plugin.category.id}"
									>{plugin.category.name}</a
								>{/if}
						</span>
						<p class="line-clamp-2 break-words text-sm">{plugin.description}</p>
						</div>
						{#if plugin.downloads > 0}
							<div class="w-16 shrink-0 text-right">
								<Sparkline
									counts={plugin.counts}
									describe={(index) => describeCount(plugin, index)}
									href={() => `/plugins/${plugin.id}`}
								/>
								<p class="mt-1 text-xs tabular-nums text-muted-foreground">
									<span class="sr-only">Downloads: </span>{formatCount(plugin.downloads)}
								</p>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
			</LongList>
		</section>
	{/each}

	<section class="page-part" aria-labelledby="weeks">
		<div class="mb-4 flex items-start justify-between gap-4">
			<h2 id="weeks" class="text-2xl font-semibold tracking-tight">New plugins each week</h2>
			<ShareButton chart="weeks" choice={weeksChoice} />
		</div>
		<WeeklyArrivals {week} bind:choice={weeksChoice} />
	</section>

	<p class="mt-10">
		<a class="link-button" href="/plugins?sort=birthdate&direction=desc">See earlier arrivals</a>
	</p>
</div>
