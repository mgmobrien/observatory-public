<script lang="ts">
	import LongList from '$lib/components/site/LongList.svelte';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { formatCount, formatDate } from '$lib/downloads/axis';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import ReleaseBars from '$lib/downloads/ReleaseBars.svelte';
	import { toDate, toDay } from '$lib/downloads/series';
	import type { UpdateWave } from '$lib/page-data';

	export let data;

	/** How many of a day's plugins show at first */
	const SHOWN = 12;

	const day = (date: string) => formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' });

	$: ({ plugins, count, dataDate } = data);
	$: waves = data.waves.flatMap(({ id, before, after }) => {
		const plugin = plugins.find((plugin) => plugin.id === id);
		return plugin ? [{ ...plugin, before, after }] : [];
	});
	const barsOf = ({ id, name, daily, releases }: UpdateWave) => ({
		id,
		name,
		daily,
		releases,
		end: dataDate
	});
	const shortDay = (date: string) => formatDate(date, { month: 'short', day: 'numeric' });
	$: days = [...new Set(plugins.map(({ date }) => date))].map(
		(date): [string, UpdateWave[]] => [date, plugins.filter((plugin) => plugin.date === date)]
	);

	const title = 'Obsidian plugins updated this week | Observatory';
	$: description = `${formatCount(count)} Obsidian plugins got a new version in the week to ${formatDate(dataDate, { month: 'long', day: 'numeric', year: 'numeric' })}. See which ones, with their downloads day by day.`;
</script>

<PageMeta {title} {description} path="/updates" />

<div class="container pb-12 pt-10">
	<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		{formatCount(count)} plugins got a new version this week
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		{#if count > plugins.length}
			These are the {formatCount(plugins.length)} most downloaded of them.
		{/if}
		A version is listed on the day it first appeared in Obsidian's counts, which can be a day or two after its
		release.
	</p>

	{#if waves.length}
		<section class="mt-10" aria-labelledby="waves-title">
			<div class="flex items-start justify-between gap-4">
				<h2 id="waves-title" class="text-2xl font-semibold tracking-tight">
					The biggest jumps in downloads after a new version
				</h2>
				<div class="flex shrink-0 items-center gap-1">
					<HelpTip
						notes={[
							'Of the plugins listed here with at least 50 downloads a day, these gained the largest percentage after a new version, compared with the seven days before it. Part of each wave is people updating a plugin that they already have.'
						]}
					/>
					<ShareButton chart="waves" />
				</div>
			</div>
			<p class="mt-1 text-sm text-muted-foreground">
				Downloads a day up to {shortDay(dataDate)}, with
				<span class="font-semibold text-orange-800 dark:text-orange-400">orange</span> for days when a new version first
				appeared
			</p>
			<ul class="mt-4 grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each waves as plugin (plugin.id)}
					<li class="link-card">
						<div class="flex items-baseline justify-between gap-3">
							<a class="text-link cover-link truncate font-semibold" href="/plugins/{plugin.id}"
								>{plugin.name}</a
							>
							<span class="max-w-[8rem] shrink-0 truncate text-sm tabular-nums">{plugin.version}</span>
						</div>
						<p class="text-sm text-muted-foreground">
							{formatCount(plugin.after)} downloads a day since {shortDay(plugin.date)}, up from {formatCount(
								plugin.before
							)}
						</p>
						<div class="mt-3 h-28 border-b border-foreground/40">
							<ReleaseBars {...barsOf(plugin)} />
						</div>
						<div
							class="flex justify-between pt-1 text-xs text-muted-foreground"
							aria-hidden="true"
						>
							<span>{shortDay(toDate(toDay(dataDate) - plugin.daily.length + 1))}</span>
							<span>{shortDay(dataDate)}</span>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#each days as [date, list], i (date)}
		<section class={i ? 'mt-12' : 'page-part'} aria-labelledby={date}>
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
				<h2 id={date} class="text-2xl font-semibold tracking-tight">{day(date)}</h2>
				<ChartKey
					items={[
						{ id: 'day', fixed: true, label: 'Daily downloads', shape: 'bar', tone: 'bg-blue-600/50 dark:bg-blue-400/60' },
						{ id: 'version', fixed: true, label: 'New version', shape: 'bar', tone: 'bg-orange-500' }
					]}
				/>
			</div>
			<LongList count={list.length} limit={SHOWN} things="plugins">
			<ul class="mt-3 grid grid-cols-1 gap-x-8 md:grid-cols-2 lg:grid-cols-3">
				{#each list as plugin, j (plugin.id)}
					<li
						class:rest={j >= SHOWN}
						class="relative flex items-baseline justify-between gap-3 border-b px-2 py-2.5 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
					>
						<a
							class="text-link min-w-0 truncate font-semibold after:absolute after:inset-0"
							href="/plugins/{plugin.id}">{plugin.name}</a
						>
						<span class="flex shrink-0 items-end gap-3">
							<span class="max-w-[6rem] truncate text-sm tabular-nums">{plugin.version}</span>
							<span class="h-6 w-20"
								><ReleaseBars {...barsOf(plugin)} listed /></span
							>
						</span>
					</li>
				{/each}
			</ul>
			</LongList>
		</section>
	{/each}

	<p class="mt-10 flex flex-wrap gap-x-6 gap-y-2">
		<a class="link-button link-button-main" href="/following">Follow the plugins you use</a>
		<a class="link-button" href="/new">See this week's new plugins</a>
	</p>
</div>
