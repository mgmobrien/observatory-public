<script lang="ts">
	import LongList from '$lib/components/site/LongList.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { formatCount } from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import PeriodTreemap from '$lib/downloads/PeriodTreemap.svelte';
	import type { PeriodWords } from '$lib/downloads/series';
	import type { PeriodTile } from '$lib/page-data';

	export let data;

	/** How many makers show at first */
	const SHOWN = 25;
	$: ({ makers, tiles, typical, total, found, query, dataDate } = data);
	$: [leader] = tiles;
	const describe = ({ id, value, change }: PeriodTile, { during, before }: PeriodWords) => ({
		href: `/makers/${id}`,
		note: change === null ? formatCount(value) : percentText(change),
		detail: `${formatCount(value)} downloads ${during}${change === null ? '' : `, ${percentText(change)} on ${before}`}`,
		hint: 'Open their page'
	});


	const title = 'The people who make Obsidian plugins | Observatory';
	$: description = `${formatCount(total)} people and groups make two or more Obsidian plugins. See who is most downloaded this week, everything they make and what else they build.`;
</script>

<PageMeta {title} {description} path="/makers" />

<div class="container pb-12 pt-10">
	<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		{leader.name}'s plugins were the most downloaded this week
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		Each tile is one of the {formatCount(total)} makers of several plugins, sized by the downloads of all their plugins
	</p>
	<div class="mt-6">
		<PeriodTreemap
			kind="makers"
			week={{ typical, tiles }}
			end={dataDate}
			label="Most downloaded makers"
			shape="full"
			notes={['Gray makers have too many new plugins to compare.']}
			share="map"
			{describe}
		/>
	</div>

	<section class="page-part scroll-mt-20" id="list" aria-labelledby="list-title">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<h2 id="list-title" class="text-2xl font-semibold tracking-tight">
				{#if query}
					{found === 1 ? '1 maker matches' : `${formatCount(found)} makers match`} “{query}”
				{:else}
					The {makers.length} most downloaded this week
				{/if}
			</h2>
			<form class="flex gap-2" action="/makers#list">
				<input
					class="h-11 w-56 rounded-lg border bg-background px-3 text-sm"
					type="search"
					name="q"
					value={query}
					placeholder="Name or GitHub account"
					aria-label="Find a maker by name or GitHub account"
				/>
				<button class="link-button">Find</button>
			</form>
		</div>
		{#if query}
			<p class="mt-2 text-sm text-muted-foreground">
				{#if !found}
					Someone with one plugin has a page only when there is more to show, such as other projects. For anyone
					else, search for their plugin at the top of the page.
				{/if}
				<a class="text-link" href="/makers#list">Show the most downloaded</a>
			</p>
		{/if}
		{#if makers.length}
			<div class="mt-5">
				<LongList count={makers.length} limit={SHOWN} things="makers">
				<table class="w-full text-sm">
					<thead class="text-left text-muted-foreground">
						<tr class="border-b">
							<th class="w-10 py-2 font-medium"><span class="sr-only">Place</span></th>
							<th class="py-2 font-medium">Maker</th>
							<th class="hidden py-2 font-medium sm:table-cell">Most downloaded plugin</th>
							<th class="py-2 text-right font-medium">Plugins</th>
							<th class="py-2 pl-3 text-right font-medium">This week</th>
							<th class="hidden py-2 text-right font-medium sm:table-cell">Change</th>
							<th class="hidden py-2 text-right font-medium md:table-cell">In total</th>
						</tr>
					</thead>
					<tbody>
						{#each makers as maker, i (maker.login)}
							<tr class="border-b" class:rest={i >= SHOWN}>
								<td class="py-2.5 tabular-nums text-muted-foreground">{maker.place ?? ''}</td>
								<td class="break-words py-2.5 font-medium">
									<a class="text-link" href="/makers/{maker.login.toLowerCase()}">{maker.name}</a>
								</td>
								<td class="hidden py-2.5 sm:table-cell">
									<a class="text-link" href="/plugins/{maker.top.id}">{maker.top.name}</a>
								</td>
								<td class="py-2.5 text-right tabular-nums">{maker.plugins}</td>
								<td class="py-2.5 pl-3 text-right tabular-nums">{formatCount(maker.week)}</td>
								<td class="hidden py-2.5 text-right tabular-nums sm:table-cell"
									>{maker.change === null ? '–' : percentText(maker.change)}</td
								>
								<td class="hidden py-2.5 text-right tabular-nums md:table-cell">{formatCount(maker.total)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
				</LongList>
			</div>
		{/if}
	</section>

	<p class="mt-10 max-w-3xl text-sm text-muted-foreground">
		A maker here is a GitHub account that owns the code of two or more plugins, counting those that have left Obsidian's list. Downloads are the numbers Obsidian
		reports, which include updates. Many makers also have
		<a class="text-link" href="/unlisted">plugins that aren't in Obsidian's store</a>.
	</p>
</div>
