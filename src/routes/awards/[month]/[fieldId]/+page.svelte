<script lang="ts">
	import { awardPath, lastDayOf, monthName, winnerTitle } from '$lib/awards';
	import { badgePath } from '$lib/badges/badge';
	import CopyBadge from '$lib/components/observatory/Awards/CopyBadge.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import { AUTOMATED_REQUESTS } from '$lib/downloads/series';
	import { OUR_PLUGINS } from '$lib/our-plugins';

	export let data;

	const THEMES = ['light', 'dark'] as const;

	$: ({ month, award, months, rule, countedThrough, fieldPage } = data);
	$: when = monthName(month);
	$: [winner, second] = award.places;
	$: times = second?.downloads ? winner.downloads / second.downloads : 0;
	$: lead = !second
		? ''
		: times >= 1.95
			? `, ${times >= 10 ? Math.round(times) : +times.toFixed(1)} times as many as ${second.name} in second place`
			: `, ahead of ${second.name} with ${formatCount(second.downloads)}`;
	$: ours = award.places.filter(({ id }) => OUR_PLUGINS.includes(id));
	$: others = months.filter((one) => one.month !== month);
	$: inflated = `${month}-01` <= AUTOMATED_REQUESTS.to && lastDayOf(month) >= AUTOMATED_REQUESTS.from;
	$: description = `${winner.name} had ${formatCount(winner.downloads)} reported downloads in ${when}, the most of ${formatCount(award.plugins)} Obsidian plugins in ${award.name}.`;
</script>

<PageMeta
	title="{winnerTitle(award, month)} | Observatory"
	{description}
	path={awardPath(month, award.id)}
/>

{#key month + award.id}
	<div class="container pb-12 pt-8">
		<header class="flex flex-col gap-6 md:flex-row-reverse md:items-center md:justify-between">
			<!-- The heading beside it says the same -->
			{#each THEMES as theme (theme)}
				<img
					class="mx-auto w-[281px] shrink-0 md:mx-0 {theme === 'light' ? 'dark:hidden' : 'hidden dark:block'}"
					src={badgePath(winner.id, month, award.id, { look: 'laurel', theme })}
					alt=""
					width="281"
					height="241"
				/>
			{/each}
			<div class="max-w-3xl">
			<h1 class="text-balance break-words text-3xl font-semibold tracking-tight sm:text-4xl">
				{winner.name} was the most downloaded Obsidian plugin for {award.job} in {when}
			</h1>
			<p class="mt-3 text-pretty text-lg text-muted-foreground">
				It had {formatCount(winner.downloads)} reported downloads{lead}. {formatCount(award.plugins)} plugins in our {award.category
					? 'subcategory'
					: 'category'} “{award.name}” were compared.
			</p>
			<p class="mt-4 flex flex-wrap gap-x-6 gap-y-2">
				<a class="link-button link-button-main" href="/plugins/{winner.id}">See {winner.name}</a>
				<a class="link-button" href="#badge">Get the badge</a>
				{#if fieldPage}<a class="link-button" href={fieldPage}>{award.name} now</a>{/if}
			</p>
			{#if ours.length}
				<p class="mt-4 text-sm text-muted-foreground">
					<a class="text-link" href="https://system3.md">System 3</a> makes Observatory and also
					{new Intl.ListFormat('en').format(ours.map(({ name }) => name))}. Every plugin is counted by the same
					rule.
				</p>
			{/if}
			</div>
		</header>

		<section class="mt-10" aria-labelledby="places-title">
			<h2 id="places-title" class="text-2xl font-semibold tracking-tight">
				The {award.places.length} most downloaded in {when}
			</h2>
			<ol class="mt-4">
				{#each award.places as { id, name, downloads }, i (id)}
					<li
						class="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-2 sm:grid-cols-[1.5rem_minmax(0,14rem)_minmax(0,1fr)_5rem]"
						class:text-lg={!i}
						class:font-semibold={!i}
					>
						<span class="text-right tabular-nums text-muted-foreground">{i + 1}</span>
						<a class="text-link break-words" href="/plugins/{id}">{name}</a>
						<span class="text-right tabular-nums sm:order-last">{formatCount(downloads)}</span>
						<span class="col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto" aria-hidden="true">
							<span
								class="block min-w-[2px] rounded-sm {i
									? 'h-3 bg-zinc-300 dark:bg-zinc-600'
									: 'h-6 bg-amber-500 dark:bg-amber-300'}"
								style="width: {(100 * downloads) / winner.downloads}%"
							></span>
						</span>
					</li>
				{/each}
			</ol>
		</section>

		<section class="mt-14 max-w-3xl" id="badge" aria-labelledby="badge-title">
			<h2 id="badge-title" class="text-2xl font-semibold tracking-tight">Do you make {winner.name}?</h2>
			<p class="mb-4 mt-2">
				Put this badge in your README. It links here, and this page keeps the result of {when} for good.
			</p>
			<CopyBadge {month} {award} />
		</section>

		<section class="mt-14 max-w-3xl" aria-labelledby="rule-title">
			<h2 id="rule-title" class="text-2xl font-semibold tracking-tight">How this was counted</h2>
			<p class="mt-3">
				The award goes to the plugin with the most downloads that Obsidian reported in the month, without the days on which it corrected a plugin's total. A
				category or
				subcategory needs at least {rule.plugins} plugins, and the winner at least {formatCount(rule.downloads)}
				downloads. Obsidian counts updates as downloads, so a plugin that releases often climbs higher than one that
				doesn’t. The result was saved with the counts through
				<time datetime={countedThrough}>{longDate(countedThrough)}</time> and doesn’t change.
			</p>
			{#if inflated}
				<p class="mt-3">
					Automated requests for old versions raised the counts of most plugins until
					{longDate(AUTOMATED_REQUESTS.to)}, and those downloads are part of these numbers.
				</p>
			{/if}
			{#if others.length}
				<h3 class="mt-6 font-semibold">Other months in {award.name}</h3>
				<ul class="mt-2">
					{#each others as one (one.month)}
						<li>
							<a class="text-link" href={awardPath(one.month, award.id)}>{monthName(one.month)}</a>: {one.winner}
						</li>
					{/each}
				</ul>
			{/if}
			<p class="mt-6"><a class="text-link font-semibold" href="/awards/{month}">All awards of {when}</a></p>
		</section>
	</div>
{/key}
