<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import { writePicks } from '$lib/following';
	import { ordinal, type PluginOpening } from '$lib/plugin-opening';
	import { subcategoryLink } from '$lib/subcategories';

	export let plugin: {
		id: string;
		name: string;
		author: string;
		description: string;
		category: string;
		categoryName?: string;
		alsoIn?: Array<{ id: string; name: string }>;
		subcategories?: Array<{ id: string; name: string; category: string }>;
		repo?: string;
		/** Set when the maker has a page of their own */
		maker?: string;
		birthdate: string;
	};
	export let opening: PluginOpening;

	$: ({ headline, note, week, lastVersion, category, total, lastCounted } = opening);
	$: categories = plugin.category
		? [{ id: plugin.category, name: plugin.categoryName ?? plugin.category }, ...(plugin.alsoIn ?? [])].map(
				(category) => ({
					...category,
					subcategories: (plugin.subcategories ?? []).filter((one) => one.category === category.id)
				})
			)
		: [];

	/** The numbers already say it for the leaders of a category */
	$: says = category && category.rank <= 10 ? null : headline;

	const big = 'text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl';
	const small = 'text-sm text-muted-foreground';
</script>

<header class="flex flex-wrap items-start pt-2 justify-between gap-x-8 gap-y-4">
	<div class="min-w-0 max-w-3xl flex-[1_1_24rem]">
		<h1 class="break-words text-4xl font-semibold tracking-tight sm:text-5xl">{plugin.name}</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			{#if plugin.author}by <MakerName name={plugin.author} maker={plugin.maker} />{/if}{#if categories.length}{plugin.author ? ', in ' : 'In '}{#each categories as { id, name, subcategories }, i (id)}{i
						? i === categories.length - 1
							? ' and '
							: ', '
						: ''}<a href="/categories/{id}" class="text-link">{name}</a>{#if subcategories.length}&nbsp;({#each subcategories as one, j (one.id)}{j
								? ', '
								: ''}<a href={subcategoryLink(one)} class="text-link">{one.name}</a>{/each}){/if}{/each}{/if}
		</p>
		<p class="mt-4 break-words text-lg">{plugin.description}</p>
		<slot />
	</div>
	<div class="flex flex-wrap gap-x-6 gap-y-2">
		{#if headline}
			<a href="obsidian://show-plugin?id={encodeURIComponent(plugin.id)}" class="link-button link-button-main"
				>Open in Obsidian</a
			>
			<a href="/following{writePicks([plugin.id])}" class="link-button">Follow</a>
			{#if plugin.repo}
				<a
					href="https://github.com/{plugin.repo}"
					rel="nofollow"
					class="link-button">GitHub</a
				>
			{/if}
		{/if}
	</div>
</header>

<dl class="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-14" data-testid="plugin-facts">
	{#if week}
		<div class="max-w-56">
			<dd class={big}>{week.value === null ? 'Unknown' : formatCount(week.value)}</dd>
			<dt class={small}>downloads this week{week.change.startsWith('. ') ? '' : week.change}</dt>
		</div>
	{/if}
	<div>
		<dd class={big}>{total.value === null ? 'Unknown' : formatCount(total.value)}</dd>
		<dt class={small}>downloads in total</dt>
	</div>
	{#if category}
		<div>
			<dd class={big}>{ordinal(category.rank)}</dd>
			<dt class={small}>of {formatCount(category.of)} in <a href="#rankings-title" class="underline-offset-4 hover:underline">{category.name}</a></dt>
		</div>
	{/if}
	{#if lastVersion}
		<div>
			<dd class={big}>{lastVersion.ago}</dd>
			<dt class="{small} flex items-center">since version {lastVersion.label}{#if note}<HelpTip label="What this means" class="-my-2">{note}</HelpTip>{/if}</dt>
		</div>
	{/if}
	{#if lastCounted}
		<div>
			<dd class={big}>{lastCounted}</dd>
			<dt class={small}>last day with a count</dt>
		</div>
	{/if}
	{#if !total.rank && plugin.birthdate}
		<div>
			<dd class={big}>{longDate(plugin.birthdate)}</dd>
			<dt class={small}>{lastCounted ? 'first listed' : "in Obsidian's list since"}</dt>
		</div>
	{/if}
</dl>
{#if says}<p class="mt-6 text-muted-foreground" data-testid="plugin-headline">{says}</p>{/if}
