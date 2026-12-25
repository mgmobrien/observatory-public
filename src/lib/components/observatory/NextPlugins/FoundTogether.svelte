<script lang="ts">
	// How much more often two plugins are found together than the other one is found anywhere:
	// a line from its share of all public vaults to its share of the vaults with this plugin.
	import { formatCount } from '$lib/downloads/axis';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import { tipFor } from '$lib/downloads/pointing';
	import type { FoundTogether } from '$lib/next-plugins';

	export let name: string;
	export let together: FoundTogether;

	/** What the reader switched off in the key */
	export let hidden = new Set<string>();

	const percent = (share: number) => `${Math.round(share * 100)}%`;
	$: ({ plugins, vaults, of } = together);
	$: end = Math.min(1, Math.ceil(Math.max(...plugins.map(({ share, usual }) => (hidden.has('share') ? usual : share))) * 10 + 0.4) / 10);
	$: ticks = Array.from({ length: Math.floor(end * 5 + 0.001) + 1 }, (_, i) => i / 5);
	$: at = (share: number) => (share / end) * 100;
	$: first = plugins.reduce((a, b) => (b.share - b.usual > a.share - a.usual ? b : a));
</script>

<h3 class="max-w-3xl text-balance text-lg font-semibold">
	{first.name} is in {percent(first.share)} of public vaults that have {name}, compared with {percent(
		first.usual
	)} of all public vaults
</h3>
<ChartKey
	class="mt-2"
	items={[
		{ id: 'share', label: `Vaults with ${name}`, shape: 'dot', tone: 'bg-emerald-600 dark:bg-emerald-500' },
		{ id: 'usual', label: 'All public vaults', shape: 'dot', tone: 'border-2 border-foreground/50 bg-background' }
	]}
	bind:hidden
/>
<div class="mt-3">
	<ul>
		{#each plugins as { id, name: other, share, usual, both } (id)}
			<li>
				<a
					href="/plugins/{id}"
					class="group grid min-h-10 grid-cols-[8rem_1fr] items-center gap-3 rounded-md hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 dark:hover:bg-emerald-950/40 sm:grid-cols-[13rem_1fr]"
					aria-label="{other}, in {percent(share)} of vaults with {name} and {percent(
						usual
					)} of all public vaults"
					use:tipFor={{
						value: `${formatCount(both)} vaults have both`,
						note: `${percent(share)} of those with ${name}, and ${percent(usual)} of all public vaults`,
						hint: `Open ${other}`
					}}
				>
					<span class="text-link truncate pl-1 text-sm font-medium group-hover:underline"
						>{other}</span
					>
					<span class="relative mr-12 block h-10">
						{#each ticks as tick (tick)}
							<span class="absolute inset-y-0 border-l border-foreground/10" style="left:{at(tick)}%"
							></span>
						{/each}
						{#if !hidden.size}
							<span
								class="absolute top-1/2 h-1 -translate-y-1/2 bg-emerald-600/40 dark:bg-emerald-500/50"
								style="left:{at(usual)}%;width:{at(share) - at(usual)}%"
							></span>
						{/if}
						{#if !hidden.has('usual')}
							<span
								class="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground/50 bg-background"
								style="left:{at(usual)}%"
							></span>
						{/if}
						{#if !hidden.has('share')}
							<span
								class="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-600 dark:bg-emerald-500"
								style="left:{at(share)}%"
							></span>
							<span
								class="absolute top-1/2 -translate-y-1/2 pl-3.5 text-xs font-semibold tabular-nums"
								style="left:{at(share)}%">{percent(share)}</span
							>
						{/if}
					</span>
				</a>
			</li>
		{/each}
	</ul>
	<div
		class="grid grid-cols-[8rem_1fr] gap-3 text-xs text-muted-foreground sm:grid-cols-[13rem_1fr]"
		aria-hidden="true"
	>
		<span></span>
		<span class="relative mr-12 h-5">
			{#each ticks as tick (tick)}
				<span class="absolute top-1 -translate-x-1/2" style="left:{at(tick)}%">{percent(tick)}</span>
			{/each}
		</span>
	</div>
</div>
<p class="mt-3 max-w-3xl text-sm text-muted-foreground">
	From GitHub's estimate of about {formatCount(of)} vaults that people have made public there, {formatCount(
		vaults
	)} of them with {name}. People who publish a vault aren't typical, and we have only counted pairs of
	the most common plugins so far.
</p>
