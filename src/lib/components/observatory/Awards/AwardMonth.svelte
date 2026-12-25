<script lang="ts">
	// Every award of one month, by category
	import { awardPath, monthName, type AwardMonthPageData } from '$lib/awards';
	import { formatCount } from '$lib/downloads/axis';

	export let data: AwardMonthPageData;

	$: ({ month, awards, months, rule } = data);
	$: groups = awards
		.filter(({ category }) => !category)
		.map((main) => ({ main, parts: awards.filter(({ category }) => category?.id === main.id) }))
		.sort((a, b) => b.main.winner.downloads - a.main.winner.downloads);
	/** Subcategories of a category that gave no award itself */
	$: rest = awards.filter(({ category }) => category && !groups.some(({ main }) => main.id === category.id));
	$: others = months.filter((one) => one !== month);
</script>

<p class="mt-3 max-w-3xl text-pretty text-lg text-muted-foreground">
	In each category and subcategory, one plugin was downloaded more than any other in {monthName(month)}. These are
	the {formatCount(awards.length)} winners, and a bar shows how a category's winner compares with the most downloaded one. The results are final, and every award keeps its page, where the plugin's maker can copy a badge for the README.
</p>
{#if others.length}
	<p class="mt-2 text-sm">
		Other months:
		{#each others as one, i (one)}{i ? ', ' : ''}<a class="text-link" href="/awards/{one}">{monthName(one)}</a
			>{/each}
	</p>
{/if}

<div class="mt-10 grid grid-cols-1 items-start gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
	{#each groups as { main, parts } (main.id)}
		<section class="min-w-0" aria-label={main.name}>
			<a class="block" href={awardPath(month, main.id)}>
				<h2 class="text-sm text-muted-foreground">{main.name}</h2>
				<p class="text-link mt-1 break-words text-2xl font-semibold tracking-tight">{main.winner.name}</p>
				<p class="mt-1 text-sm text-muted-foreground">
					{formatCount(main.winner.downloads)} downloads, among {formatCount(main.plugins)} plugins
				</p>
				<span class="mt-3 block" aria-hidden="true">
					<span
						class="block h-3 min-w-[2px] rounded-sm bg-amber-500 dark:bg-amber-300"
						style="width: {(100 * main.winner.downloads) / groups[0].main.winner.downloads}%"
					></span>
				</span>
			</a>
			{#if parts.length}
				<ul class="mt-4 divide-y border-t">
					{#each parts as { id, name, winner } (id)}
						<li>
							<a
								class="block py-2.5 text-sm"
								href={awardPath(month, id)}
							>
								<span class="block text-muted-foreground">{name}</span>
								<span class="flex justify-between gap-3">
									<span class="text-link min-w-0 break-words font-medium">{winner.name}</span>
									<span class="shrink-0 tabular-nums">{formatCount(winner.downloads)}</span>
								</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/each}
	{#if rest.length}
		<section class="min-w-0" aria-label="More subcategories">
			<h2 class="text-sm text-muted-foreground">More subcategories</h2>
			<ul class="mt-3 divide-y border-t">
				{#each rest as { id, name, winner } (id)}
					<li>
						<a class="block py-2.5 text-sm" href={awardPath(month, id)}>
							<span class="block text-muted-foreground">{name}</span>
							<span class="text-link font-medium">{winner.name}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<section class="mt-14 max-w-3xl" aria-labelledby="rule-title">
	<h2 id="rule-title" class="text-2xl font-semibold tracking-tight">How a plugin wins</h2>
	<p class="mt-3">
		The plugin with the most reported downloads in a calendar month wins, by the same rule for everyone. A category
		or subcategory needs at least {rule.plugins} plugins, and the winner at least {formatCount(rule.downloads)}
		downloads. A plugin counts in every place that lists it. We save the
		results once, at least five days after the month ends.
	</p>
</section>
