<script lang="ts">
	// The plugins most like this one, each with its last six months. ComparePlugins has them on one chart.
	import { describeWeek, formatCount } from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { weekLink } from '$lib/downloads/week-link';
	import type { NextPlugin } from '$lib/next-plugins';

	export let name: string;
	/** Downloads this week, or null when the plugin wasn't counted */
	export let own: number | null;
	/** Closest first */
	export let similar: NextPlugin[];
	/** Whether they are close enough to call them the most similar */
	export let close: boolean;
	export let dataDate: string;

	/** Cards on a phone before the button for the rest */
	const PHONE_CARDS = 4;
	let showAll = false;

	$: counted = similar.filter(({ week }) => week !== null);
	$: ahead = counted.filter(({ week }) => own !== null && week! > own).length;
	$: title =
		own === null || counted.length < 3 || !close
			? `Plugins like ${name}`
			: ahead === 0
				? `${name} is more downloaded than the plugins most like it`
				: ahead === counted.length
					? `The plugins most like ${name} are all more downloaded`
					: `${ahead} of the ${counted.length} plugins most like ${name} ${ahead === 1 ? 'is' : 'are'} more downloaded`;
</script>

<section id="similar" aria-labelledby="similar-title" class="scroll-mt-20">
	<h2 id="similar-title" class="max-w-3xl text-balance text-2xl font-semibold tracking-tight">
		{title}
	</h2>

	<ul class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
		{#each similar as plugin, i (plugin.id)}
			<li
				class="link-card flex min-w-0 flex-col p-3 sm:p-4"
				class:max-sm:hidden={i >= PHONE_CARDS && !showAll}
			>
				<a
					class="text-link cover-link break-words font-semibold"
					href="/plugins/{plugin.id}">{plugin.name}</a
				>
				<p class="mt-1 line-clamp-2 break-words text-xs text-muted-foreground sm:text-sm lg:line-clamp-3">
					{plugin.description}
				</p>
				<div class="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2 pt-3">
					<p class="text-xs text-muted-foreground">
						<span class="block text-lg font-semibold leading-tight tabular-nums text-foreground"
							>{plugin.week === null ? 'Not counted' : formatCount(plugin.week)}</span
						>
						this week{plugin.week === null || plugin.change === null ? '' : `, ${percentText(plugin.change)}`}
					</p>
					{#if plugin.weeks.filter((week) => week !== null).length > 1}
						<span class="relative z-10">
							<Sparkline
								counts={plugin.weeks}
								width={72}
								height={32}
								describe={(index) =>
									describeWeek(plugin.weeks[index], dataDate, plugin.weeks.length - 1 - index)}
								href={(index) =>
									`/plugins/${plugin.id}${weekLink(dataDate, plugin.weeks.length - 1 - index)}`}
							/>
						</span>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	{#if similar.length > PHONE_CARDS && !showAll}
		<button type="button" class="link-button mt-3 sm:hidden" on:click={() => (showAll = true)}>
			Show {similar.length - PHONE_CARDS} more similar plugins
		</button>
	{/if}
	<p class="mt-3 text-sm text-muted-foreground">
		We match plugins by what they do and what people would search for to find them. A plugin with
		more downloads moves up a little. Being on this list says nothing about quality.
	</p>
</section>
