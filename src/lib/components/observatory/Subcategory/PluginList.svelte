<script lang="ts">
	// Every plugin of the subcategory, to sort and to search
	import { describeWeek, formatCount, shortDate } from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { weekLink } from '$lib/downloads/week-link';
	import type { SubcategoryPlugin } from '$lib/subcategory-page';

	export let plugins: SubcategoryPlugin[];
	export let dataDate: string;

	/** Rows before the button for the rest */
	export let atFirst = 10;

	type Order = 'week' | 'change' | 'since' | 'version';
	const ORDERS: Array<{ value: Order; label: string }> = [
		{ value: 'week', label: 'This week' },
		{ value: 'change', label: 'Growth' },
		{ value: 'since', label: 'Newest' },
		{ value: 'version', label: 'Updated' }
	];
	/** Small plugins double by chance, so growth leaves them until last */
	const MIN_WEEK = 25;

	let order: Order = 'week';
	let words = '';
	let showAll = false;

	const ORDER: Record<Order, (a: SubcategoryPlugin, b: SubcategoryPlugin) => number> = {
		week: (a, b) => (b.week ?? -1) - (a.week ?? -1),
		change: (a, b) =>
			Number((b.week ?? 0) >= MIN_WEEK) - Number((a.week ?? 0) >= MIN_WEEK) ||
			(b.change ?? -9) - (a.change ?? -9),
		since: (a, b) => b.since.localeCompare(a.since),
		version: (a, b) => (b.version ?? '').localeCompare(a.version ?? '')
	};
	$: looking = words.trim().toLowerCase().split(/\s+/).filter(Boolean);
	$: found = plugins
		.filter(({ name, description }) => {
			const text = `${name} ${description}`.toLowerCase();
			return looking.every((word) => text.includes(word));
		})
		.sort(ORDER[order]);

	function dated({ since, version }: SubcategoryPlugin, order: Order) {
		if (order === 'since') return `Arrived ${shortDate(since)}`;
		return version ? `Latest version ${shortDate(version)}` : '';
	}
</script>

{#if plugins.length > 6}
	<div class="mb-4 flex flex-wrap items-center gap-3">
		<input
			type="search"
			bind:value={words}
			placeholder="Find in these {plugins.length} plugins"
			aria-label="Find in these {plugins.length} plugins"
			class="h-11 w-full min-w-0 rounded-lg border bg-card px-3 text-base sm:max-w-xs"
		/>
		<SegmentedControl label="Order" options={ORDERS} bind:value={order} />
	</div>
{/if}
<ul class="pane divide-y overflow-hidden px-2 py-1">
	{#each found as plugin, i (plugin.id)}
		{@const { id, name, description, week, change, weeks } = plugin}
		{@const shown = i < atFirst || showAll || looking.length > 0}
		<li
			class="relative flex items-center gap-4 px-2 py-3 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
			class:hidden={!shown}
		>
			<div class="min-w-0 flex-1">
				<a class="text-link font-medium after:absolute after:inset-0" href="/plugins/{id}">{name}</a
				>
				<p class="line-clamp-2 text-sm text-muted-foreground">{description}</p>
				<p class="mt-0.5 text-xs text-muted-foreground">
					{[dated(plugin, order), plugin.mainly ? `Mainly for ${plugin.mainly}` : '']
						.filter(Boolean)
						.join('. ')}
				</p>
			</div>
			{#if shown && weeks.filter((count) => count !== null).length > 1}
				<div class="relative z-10 hidden sm:block">
					<Sparkline
						counts={weeks}
						width={96}
						height={30}
						describe={(index) => ({
							...describeWeek(weeks[index], dataDate, weeks.length - 1 - index),
							hint: `Open ${name}`
						})}
						href={(index) => `/plugins/${id}${weekLink(dataDate, weeks.length - 1 - index)}`}
					/>
				</div>
			{/if}
			<p class="w-20 shrink-0 text-right">
				<span class="block font-semibold tabular-nums"
					>{week === null ? '–' : formatCount(week)}</span
				>
				<span class="text-xs text-muted-foreground">
					{week === null
						? 'not counted'
						: change === null
							? 'this week'
							: `${percentText(change)}${change >= 10 ? ' last week' : ''}`}
				</span>
			</p>
		</li>
	{:else}
		<li class="px-2 py-6 text-muted-foreground">No plugin here matches “{words.trim()}”.</li>
	{/each}
</ul>
{#if plugins.length > atFirst && !showAll && !looking.length}
	<button type="button" class="link-button mt-4" on:click={() => (showAll = true)}
		>Show all {plugins.length}</button
	>
{/if}
