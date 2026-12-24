<script lang="ts">
	// What is going on in a category: a short account, the two-by-two, and what each score rests on
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import TwoByTwoChart from '$lib/downloads/TwoByTwoChart.svelte';
	import type { TwoByTwo } from '$lib/two-by-two';

	export let data: TwoByTwo;

	$: ({ anchor, title, account, why, checked, x, y, plugins } = data);
	$: day = new Date(checked).toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	$: sharesSpot = new Set(plugins.map(({ x, y }) => `${x},${y}`)).size < plugins.length;
</script>

<section aria-labelledby="{anchor}-title" id={anchor}>
	<div class="flex items-start justify-between gap-4">
		<h2 id="{anchor}-title" class="text-2xl font-semibold tracking-tight">{title}</h2>
		<ShareButton chart="apart" choice={{ view: anchor }} />
	</div>
	<div class="mb-6 mt-2 max-w-3xl space-y-3">
		{#each account as paragraph (paragraph)}
			<p>{@html paragraph}</p>
		{/each}
	</div>
	<TwoByTwoChart chart={data} label="{title}. Each plugin has two scores from 1 to 10." />
	<p class="mt-4 max-w-3xl text-sm text-muted-foreground">
		{plugins.length} plugins, scored from 1 to 10 on both questions.
		{#if sharesSpot}Dots side by side have the same two scores.{/if}
		The scores rest on what each maker says in writing, checked on {day}.
		We haven't tested the plugins for this chart.
	</p>
	<details class="mt-4">
		<summary class="text-link w-fit cursor-pointer font-medium">
			How each plugin was scored
		</summary>
		<div class="mt-4 max-w-3xl space-y-3">
			{#each why as paragraph (paragraph)}
				<p>{@html paragraph}</p>
			{/each}
		</div>
		<div class="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
			{#each [x, y] as { name, rungs } (name)}
				<div>
					<h3 class="font-semibold">{name}</h3>
					<ol class="mt-2 list-decimal space-y-1 pl-7 text-sm">
						{#each rungs as rung (rung)}<li>{rung}</li>{/each}
					</ol>
				</div>
			{/each}
		</div>
		<ul class="pane mt-8 divide-y px-4 py-1 text-sm">
			{#each plugins as { id, name, x: across, y: up, xWhy, yWhy, xWhyEnglish, yWhyEnglish, yCounted } (id)}
				<li class="grid gap-x-6 gap-y-1 py-3 md:grid-cols-[11rem_1fr_1fr]">
					<a class="text-link font-medium" href="/plugins/{id}">{name}</a>
					<p>
						<strong>{x.short} {across}.</strong>
						<q class="text-muted-foreground">{xWhy}</q>
						{#if xWhyEnglish}(our translation: {xWhyEnglish}){/if}
					</p>
					<p>
						<strong>{y.short} {up}.</strong>
						{#if yCounted}<span class="text-muted-foreground">{yWhy}</span>
						{:else}<q class="text-muted-foreground">{yWhy}</q>{/if}
						{#if yWhyEnglish}(our translation: {yWhyEnglish}){/if}
					</p>
				</li>
			{/each}
		</ul>
	</details>
</section>
