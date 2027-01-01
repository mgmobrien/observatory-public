<script lang="ts">
	import LongList from '$lib/components/site/LongList.svelte';
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import type { DepartureNote } from '$lib/departed-plugins';
	import { AUTOMATIC_REVIEW_URL, REMOVAL_LIST_URL, formatDay } from '$lib/departed-plugins';

	import PointChart from '$lib/downloads/PointChart.svelte';
	import { columns } from '$lib/downloads/pointing';

	export let data;

	/** How many of a month's plugins show at first */
	const SHOWN = 12;

	const title = 'Plugins that left the Obsidian plugin list | Observatory';

	$: ({ listDate, total, withReason, withNote, chart, months } = data);
	$: description = `${total.toLocaleString('en-US')} plugins that were once in Obsidian's plugin list and no longer are, with the date each was last listed and Obsidian's reason where it gave one.`;
	$: highest = Math.max(...chart.map(({ count }) => count), 1);

	/** What the list says after the date. The plugin's page has the full quote and its source. */
	const shortNote = ({ kind, quotes }: DepartureNote) =>
		({
			removed: `Obsidian removed it: “${quotes[0]}”`,
			warned: 'Obsidian had warned its maker',
			retired: 'retired by its maker'
		})[kind];

	// On the first days of a month nothing has left yet, so that month has no section to lead to
	$: sectionFor = (index: number) =>
		(chart.slice(0, index + 1).findLast(({ count }) => count) ?? months[0]).month;

	const formatMonth = (month: string, style: 'long' | 'short' = 'long') =>
		new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
			month: style,
			year: 'numeric',
			timeZone: 'UTC'
		});
</script>

<PageMeta {title} {description} path="/departed" />

<div class="container pb-6 pt-8">
	<h1 class="mb-2 text-3xl font-semibold tracking-tight sm:text-4xl">Departed plugins</h1>
	<p class="mb-6 max-w-3xl text-muted-foreground">
		{total.toLocaleString('en-US')} plugins that Obsidian once listed were missing from its list on
		{formatDay(listDate)}.
	</p>

	<figure class="mb-8">
		<figcaption class="mb-3 flex items-center justify-between gap-4 text-sm font-medium">
			Departures by month last listed
			<ShareButton chart="months" />
		</figcaption>
		<PointChart
			class="h-48 border-b"
			place="beside"
			label="Departures in each month, from {formatMonth(chart[0].month)} to {formatMonth(
				chart[chart.length - 1].month
			)}. Leads to the month's plugins. Use the arrow keys to read single months."
			at={columns(chart.length)}
			describe={(index) => ({
				value: `${chart[index].count.toLocaleString('en-US')} ${chart[index].count === 1 ? 'departure' : 'departures'}`,
				note: formatMonth(chart[index].month),
				hint: chart[index].count ? 'Show them below' : undefined
			})}
			href={(index) => `#${sectionFor(index)}`}
			let:index
		>
			<div class="flex h-full items-end gap-1">
				{#each chart as { month, count }, i (month)}
					<div class="flex h-full flex-1 flex-col justify-end">
						<span class="hidden pb-1 text-center text-xs text-muted-foreground sm:block">{count}</span>
						<div
							class="rounded-t {i === index ? 'bg-foreground' : 'bg-emerald-600 dark:bg-emerald-500'}"
							style="height: {(count / highest) * 85}%"
						></div>
					</div>
				{/each}
			</div>
		</PointChart>
		<div class="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden="true">
			<span>{formatMonth(chart[0].month, 'short')}</span>
			<span>{formatMonth(chart[chart.length - 1].month, 'short')}</span>
		</div>
	</figure>

	<div class="mb-8 max-w-3xl space-y-3 text-sm leading-relaxed">
		<p>
			Departures rose from May 2026, when Obsidian began
			<a href={AUTOMATIC_REVIEW_URL} class="underline">reviewing every release automatically</a> and
			taking a plugin out of the list when a release doesn't pass. Many plugins return within days, so
			the newest months probably include some that will be back.
		</p>
		<p>
			<a href={REMOVAL_LIST_URL} class="underline">Obsidian's removal list</a> gives a reason for
			{withReason} of these plugins, but it has had no new entries since April 2026. We also look for what
			Obsidian's reviewers and the makers wrote on GitHub. There, Obsidian explained the removal of
			{withNote.removed} more plugins and had warned the makers of {withNote.warned}, and {withNote.retired}
			makers said that their plugin is retired or replaced. Each plugin's page has the exact words and a link.
		</p>
		<p>
			For the other {(
				total -
				withReason -
				withNote.removed -
				withNote.warned -
				withNote.retired
			).toLocaleString('en-US')} we know only the date. A departure on its own says nothing about a plugin's
			quality or safety.
		</p>
	</div>

	{#each months as { month, plugins }, i}
		<h2 id={month} class="mb-2 scroll-mt-20 text-xl font-semibold {i ? 'mt-10' : 'page-part'}">
			{formatMonth(month)}
			<span class="text-sm font-normal text-muted-foreground">({plugins.length})</span>
		</h2>
		<LongList count={plugins.length} limit={SHOWN} things="plugins">
		<ul class="space-y-1 text-sm">
			{#each plugins as plugin, j}
				<li class:rest={j >= SHOWN}>
					<a href="/plugins/{plugin.id}" class="text-link font-medium">{plugin.name}</a>
					{#if plugin.author}by <MakerName name={plugin.author} maker={plugin.maker} />{/if}
					<span class="text-muted-foreground"
						>· last listed {formatDay(plugin.lastListed)}{plugin.reason
							? ` · “${plugin.reason}”`
							: plugin.note
								? ` · ${shortNote(plugin.note)}`
								: ''}</span
					>
				</li>
			{/each}
		</ul>
		</LongList>
	{/each}
</div>
