<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { describeWeek, formatCount, longDate, shortDate } from '$lib/downloads/axis';
	import { columns } from '$lib/downloads/pointing';
	import { weekLink } from '$lib/downloads/week-link';
	import { writePicks } from '$lib/following';
	import { ordinal, type PluginOpening } from '$lib/plugin-opening';
	import { releaseNotes } from '$lib/release-notes';
	import { subcategoryLink } from '$lib/subcategories';
	import PlaceList from './PlaceList.svelte';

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
	/** False when the page has no main chart to lead to */
	export let hasChart = true;

	$: ({ headline, note, week, lastVersion, category, total, lastCounted } = opening);
	$: categories = plugin.category
		? [{ id: plugin.category, name: plugin.categoryName ?? plugin.category }, ...(plugin.alsoIn ?? [])].map(
				(category) => ({
					...category,
					subcategories: (plugin.subcategories ?? []).filter((one) => one.category === category.id)
				})
			)
		: [];

	$: weeks = week?.weeks ?? [];
	$: peak = Math.max(1, ...weeks.map((value) => value ?? 0));

	$: ago = (index: number) => weeks.length - 1 - index;
	$: marks = lastVersion?.marks ?? [];
	/** Departed plugins often take their repository with them */
	$: repo = opening.headline ? plugin.repo : undefined;
	/** Where the plugin stands when the full list is sorted by total downloads, 50 on a page */
	$: rankPage = total.rank ? Math.ceil(total.rank / 50) : 1;


	/** With fewer, a chart is only a few blocks */
	const FEWEST_WEEKS = 4;
	const FEWEST_MARKS = 3;

	const tile = 'border-t-2 border-foreground pt-3';
	const big = 'text-3xl font-semibold leading-tight tracking-tight tabular-nums sm:text-4xl';
	const small = 'mt-1 text-sm text-muted-foreground lg:min-h-[2.5rem]';
</script>

<header class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
	<div class="min-w-0 max-w-3xl flex-[1_1_24rem]">
		<h1 class="break-words text-2xl font-semibold tracking-tight">{plugin.name}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			{#if plugin.author}by <MakerName name={plugin.author} maker={plugin.maker} />{/if}{#if categories.length}{plugin.author ? ', in ' : 'In '}{#each categories as { id, name, subcategories }, i (id)}{i
						? i === categories.length - 1
							? ' and '
							: ', '
						: ''}<a href="/categories/{id}" class="text-link">{name}</a>{#if subcategories.length}&nbsp;({#each subcategories as one, j (one.id)}{j
								? ', '
								: ''}<a href={subcategoryLink(one)} class="text-link">{one.name}</a>{/each}){/if}{/each}{/if}
		</p>
		<p class="mt-2 break-words">{plugin.description}</p>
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

{#if headline}
	<p
		class="mt-8 max-w-4xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.08]"
		data-testid="plugin-headline"
	>
		{headline}
	</p>
	<p class="mt-3 max-w-2xl text-muted-foreground">{note}</p>
{/if}

<div class="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4" data-testid="plugin-facts">
	{#if week}
		<div class={tile}>
			<p class={big}>{week.value === null ? 'Unknown' : formatCount(week.value)}</p>
			<p class={small}>downloads this week{week.change}</p>
			{#if weeks.length >= FEWEST_WEEKS}
				<p class="mt-3 text-xs text-muted-foreground">
					{weeks.length === 26 ? 'Weekly downloads in the last six months' : 'Weekly downloads since the first count'}
				</p>
				<PointChart
					place="below"
					class="mt-1.5 h-14"
					label="Downloads in each of the last {weeks.length} weeks. {hasChart
						? 'Opens the week in the chart below. '
						: ''}Use the arrow keys to read single weeks."
					at={columns(weeks.length)}
					describe={(index) => ({
						...describeWeek(weeks[index], week.end, ago(index)),
						hint: hasChart ? 'Show in the chart below' : undefined
					})}
					href={hasChart ? (index) => weekLink(week.end, ago(index)) : undefined}
					let:index
				>
					<svg
						class="h-full w-full"
						viewBox="0 0 {weeks.length} {peak}"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						{#each weeks as value, i}
							{#if value}
								<rect
									x={i + 0.1}
									y={peak - value}
									width="0.8"
									height={value}
									class={i === index
										? 'fill-foreground'
										: i === weeks.length - 1
											? 'fill-emerald-600 dark:fill-emerald-500'
											: 'fill-zinc-300 dark:fill-zinc-700'}
								/>
							{/if}
						{/each}
					</svg>
				</PointChart>
			{/if}
		</div>
	{/if}

	{#if lastCounted}
		<div class={tile}>
			<p class={big}>{lastCounted}</p>
			<p class={small}>is the last day with a download count</p>
		</div>
	{/if}

	{#if lastVersion}
		<div class={tile}>
			<p class={big}>{lastVersion.ago}</p>
			<p class={small}>
				since version {lastVersion.label}{lastVersion.count === 1
					? ', the only one so far'
					: `, the ${lastVersion.isLatest ? 'latest' : 'highest'} of ${formatCount(lastVersion.count)}`}
			</p>
			{#if marks.length >= FEWEST_MARKS}
				<p class="mt-3 text-xs text-muted-foreground">
					<span class="mr-1 inline-block h-2.5 w-0.5 translate-y-px bg-orange-500" aria-hidden="true"
					></span>New version, since {shortDate(lastVersion.from)}
				</p>
				<PointChart
					place="below"
					class="mt-1.5 h-14 border-b border-foreground/40"
					label="Days with new versions since {longDate(lastVersion.from)}. {repo
						? 'Opens the release notes. '
						: ''}Use the arrow keys to read single versions."
					at={marks.map(({ at }) => at)}
					describe={(index) => ({
						value: marks[index].version,
						note: `First seen ${longDate(marks[index].date)}`,
						hint: repo ? 'Open the release notes' : undefined
					})}
					href={repo ? (index) => releaseNotes(repo, marks[index].version) : undefined}
					rel="nofollow"
					let:index
				>
					{#each marks as { at, date }, i (date)}
						<span
							class="absolute bottom-0 rounded-t-full {i === index
								? 'z-10 h-12 w-1 bg-foreground'
								: 'h-8 w-0.5 bg-orange-500'}"
							style="left: calc({at} * (100% - 2px))"
						></span>
					{/each}
				</PointChart>
			{/if}
		</div>
	{/if}

	{#if category}
		<div class={tile}>
			<p class={big}>{ordinal(category.rank)}</p>
			<p class={small}>
				of {formatCount(category.of)} in
				<a href="/categories/{category.id}" class="text-link"
					>{category.name}</a
				> by downloads this week
			</p>
			<PlaceList
				places={category.around}
				tied={category.tied}
				id={plugin.id}
				unit="downloads this week"
				label="Plugins next to {plugin.name} in {category.name}"
			/>
		</div>
	{/if}

	<div class={tile}>
		<p class={big}>{total.value === null ? 'Unknown' : formatCount(total.value)}</p>
		<p class={small}>
			downloads in total{total.rank
				? `, ${ordinal(total.rank)} of all ${formatCount(total.of)} plugins`
				: ''}
		</p>
		{#if total.rank}
			<PlaceList
				places={total.around}
				tied={total.tied}
				id={plugin.id}
				unit="downloads in total"
				label="Plugins next to {plugin.name} by total downloads"
			/>
			<p class="mt-1 text-xs text-muted-foreground">
				{#if total.moved}{total.moved} on the{:else}See the{/if}
				<a class="text-link" href="/plugins?sort=downloads&page={rankPage}">full list</a>
			</p>
		{:else if plugin.birthdate}
			<p class="mt-3 text-sm text-muted-foreground">
				{lastCounted ? 'First listed' : "In Obsidian's list since"} {longDate(plugin.birthdate)}
			</p>
		{/if}
	</div>
</div>
