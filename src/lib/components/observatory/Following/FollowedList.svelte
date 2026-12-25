<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	// One row per plugin: its new versions on a strip of 30 days, the newest one, and its downloads
	import X from 'lucide-svelte/icons/x';
	import { formatCount, formatDate, shortDate } from '$lib/downloads/axis';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { releaseNotes } from '$lib/release-notes';
	import { dayCount } from '$lib/downloads/change';
	import { toDay } from '$lib/downloads/series';
	import { firstDay, isThisWeek, newestFirst, RELEASE_DAYS } from '$lib/following';
	import type { FollowedPlugin } from '$lib/following';

	export let plugins: FollowedPlugin[];
	export let dataDate: string;
	/** Leave out for a list that can't be changed */
	export let remove: ((id: string) => void) | undefined = undefined;

	$: from = firstDay(dataDate, RELEASE_DAYS);
	$: place = (date: string) => ((toDay(date) - toDay(from) + 0.5) / RELEASE_DAYS) * 100;

	const day = (date: string) => formatDate(date, { month: 'short', day: 'numeric' });
	/** With the year only when it isn't obvious */
	$: seen = (date: string) => (date >= from ? day(date) : shortDate(date));

	const notes = (plugin: FollowedPlugin, version: string) =>
		releaseNotes(plugin.repo!, version);

	function describeChange({ week, change, uncounted, since }: FollowedPlugin): string {
		if (since) return `first counted on ${day(since)}`;
		if (week === null) return 'not counted this week';
		const missed = uncounted ? `, with ${dayCount(uncounted)} not counted` : '';
		if (change === null) return `too little to compare it with${missed}`;
		const percent = Math.round(change * 100);
		if (!percent) return `about the same as the week before${missed}`;
		if (change >= 2) return `${formatCount(Math.round(change + 1))} times as many as the week before${missed}`;
		return `${formatCount(Math.abs(percent))}% ${percent > 0 ? 'more' : 'fewer'} than the week before${missed}`;
	}

	const columns =
		'md:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.1fr)_2.75rem] md:gap-x-6';
</script>

<div>
	<div
		class="hidden items-end border-b py-3 text-sm text-muted-foreground md:grid {columns}"
		aria-hidden="true"
	>
		<span>Plugin</span>
		<span class="flex justify-between gap-2">
			<span>{day(from)}</span><span>New versions</span><span>{day(dataDate)}</span>
		</span>
		<span>Newest version</span>
		<span>Downloads this week</span>
	</div>
	<ul class="divide-y">
		{#each newestFirst(plugins) as plugin (plugin.id)}
			{@const releases = [...(plugin.releases ?? [])].sort(([, a], [, b]) => a.localeCompare(b))}
			<li
				class="relative grid grid-cols-2 items-center gap-x-4 gap-y-3 py-4 {columns}"
				data-testid="followed-plugin"
			>
				<div class="col-span-2 min-w-0 pr-12 md:col-span-1 md:pr-0">
					<a class="text-link block truncate text-lg font-semibold" href="/plugins/{plugin.id}"
						>{plugin.name}</a
					>
					{#if plugin.author}
						<span class="block truncate text-sm text-muted-foreground">by <MakerName name={plugin.author} maker={plugin.maker} /></span>
					{/if}
				</div>

				{#if plugin.lastListed}
					<p class="col-span-2 text-sm text-muted-foreground md:col-span-3">
						This plugin is no longer in Obsidian's list, where we last saw it on {shortDate(
							plugin.lastListed
						)}.
					</p>
				{:else}
					<div class="relative col-span-2 h-9 md:col-span-1">
						<span
							class="absolute inset-y-0 right-0 rounded-md bg-emerald-100 dark:bg-emerald-950"
							style="width: {(7 / RELEASE_DAYS) * 100}%"
							aria-hidden="true"
						></span>
						<span class="absolute inset-x-0 top-1/2 border-t" aria-hidden="true"></span>
						{#if releases.length}
							<!-- For the pointer only: the newest version's notes are linked beside it -->
							<PointChart
								class="h-full"
								label=""
								listed
								at={releases.map(([, date]) => place(date) / 100)}
								describe={(index) => ({
									value: releases[index][0],
									note: `First seen ${day(releases[index][1])}`,
									hint: plugin.repo ? 'Open the release notes' : undefined
								})}
								href={plugin.repo ? (index) => notes(plugin, releases[index][0]) : undefined}
								rel="nofollow"
								let:index
							>
								{#each releases as [, date], i (date)}
									<span
										class="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full {isThisWeek(
											date,
											dataDate
										)
											? 'bg-emerald-600 dark:bg-emerald-400'
											: 'bg-orange-500'} {i === index ? 'ring-4 ring-foreground/40' : ''}"
										style="left: {place(date)}%"
									></span>
								{/each}
							</PointChart>
						{/if}
						<span class="sr-only">
							{releases.length
								? `New versions on ${releases.map(([, date]) => day(date)).join(', ')}`
								: `No new version since ${day(from)}`}
						</span>
					</div>

					<div class="min-w-0 self-start md:self-center">
						{#if plugin.latest}
							{@const [version, date] = plugin.latest}
							<span class="block truncate font-semibold tabular-nums">{version}</span>
							<span class="block text-sm text-muted-foreground">
								{seen(date)}{#if plugin.repo}, <a
										class="text-link"
										href={notes(plugin, version)}
										rel="nofollow"
										aria-label="Release notes for {plugin.name} {version}">see notes</a
									>{/if}
							</span>
						{:else}
							<span class="text-sm text-muted-foreground">Not clear from Obsidian's counts</span>
						{/if}
					</div>

					<div class="min-w-0 self-start md:self-center">
						{#if plugin.week === null}
							<span class="text-sm text-muted-foreground">Downloads not counted this week</span>
						{:else}
							<span class="block font-semibold tabular-nums"
								>{formatCount(plugin.week)}{' '}<span class="md:hidden">downloads</span></span
							>
							<span class="block text-sm text-muted-foreground">{describeChange(plugin)}</span>
						{/if}
					</div>
				{/if}

				{#if remove}
					<button
						type="button"
						class="absolute right-2 top-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:static"
						aria-label="Stop following {plugin.name}"
						on:click={() => remove?.(plugin.id)}
					>
						<X class="h-4 w-4" aria-hidden="true" />
					</button>
				{/if}
			</li>
		{/each}
	</ul>
</div>
