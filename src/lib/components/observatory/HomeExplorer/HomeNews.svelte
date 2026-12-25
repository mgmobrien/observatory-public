<script lang="ts">
	// This week's new versions and new plugins, under the homepage's explorer
	import { describeDay, formatCount, formatDate } from '$lib/downloads/axis';
	import { toDate, toDay } from '$lib/downloads/series';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { weekLink } from '$lib/downloads/week-link';
	import type { HomePageData } from '$lib/page-data';

	export let home: HomePageData;
	/** Plugins that joined Obsidian's list this week, as on /new */
	export let added: number;

	const shortDay = (date: string) => formatDate(date, { month: 'short', day: 'numeric' });
	const item = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t py-3';
</script>

<div class="grid gap-x-14 gap-y-12 lg:grid-cols-2">
	<section aria-labelledby="new-versions" class="min-w-0">
		<h2 id="new-versions" class="text-xl font-semibold tracking-tight sm:text-2xl">New versions</h2>
		<p class="mb-3 mt-1 text-muted-foreground">
			{formatCount(home.updates.count)} plugins were updated this week. The lines show
			four weeks of downloads{home.updates.plugins.some(({ daily }) =>
				daily.slice(daily.findIndex((count) => count !== null)).includes(null)
			)
				? ', dotted where days are missing from the counts'
				: ''}.
		</p>
		<ul>
			{#each home.updates.plugins as { id, name, version, date, daily } (id)}
				<li class={item}>
					<div class="min-w-0">
						<a class="text-link font-medium" href="/plugins/{id}">{name}</a>
						<p class="truncate text-sm text-muted-foreground">Version {version}, {shortDay(date)}</p>
					</div>
					<Sparkline
						counts={daily}
						width={130}
						height={34}
						describe={(i) => describeDay(daily[i], toDate(toDay(home.dataDate) - (daily.length - 1 - i)))}
						href={(i) => `/plugins/${id}${weekLink(home.dataDate, Math.floor((daily.length - 1 - i) / 7))}`}
					/>
				</li>
			{/each}
		</ul>
		<a class="link-button mt-3" href="/updates">See {formatCount(home.updates.count)} updated plugins</a>
	</section>

	<section aria-labelledby="new-plugins" class="min-w-0">
		<h2 id="new-plugins" class="text-xl font-semibold tracking-tight sm:text-2xl">New plugins</h2>
		<p class="mb-3 mt-1 text-muted-foreground">
			<a class="text-link font-medium" href="/new">{formatCount(added)} plugins</a> arrived this week, and these
			have the most downloads.
		</p>
		<ul>
			{#each home.arrivals as { id, name, description, date, downloads } (id)}
				<li class={item}>
					<div class="min-w-0">
						<a class="text-link font-medium" href="/plugins/{id}">{name}</a>
						<p class="line-clamp-2 text-sm text-muted-foreground sm:line-clamp-1">{description}</p>
					</div>
					<p class="text-right text-sm tabular-nums">
						{formatCount(downloads)}
						<span class="block text-xs text-muted-foreground">since {shortDay(date)}</span>
					</p>
				</li>
			{/each}
		</ul>
		<a class="link-button mt-3" href="/new">See {formatCount(added)} new plugins</a>
	</section>
</div>

<div class="link-card mt-12">
	<a class="text-link cover-link text-lg font-semibold" href="/this-week">This week in Obsidian plugins</a>
	<p class="mt-1 text-muted-foreground">
		See the plugins that gained or lost the most downloads, the weekly leaders and what is climbing.
	</p>
</div>
