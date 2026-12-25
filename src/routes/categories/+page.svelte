<script lang="ts">
	import CategoryGrowth from '$lib/components/observatory/CategoryGrowth/CategoryGrowth.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { categoryIcons } from '$lib/config/observatory/categoryIcons';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import PeriodTreemap from '$lib/downloads/PeriodTreemap.svelte';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import { RANGE_DAYS, type Period, type PeriodWords, type Range } from '$lib/downloads/series';
	import { PAGE_DATA_PATH, type CategoryLines, type PeriodTile } from '$lib/page-data';
	import { describeWeek, formatCount, formatDate } from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import { subcategoryLink } from '$lib/subcategories';

	export let data;

	const ORDERS = [
		{ value: 'week', label: 'This week' },
		{ value: 'change', label: 'Growth' },
		{ value: 'plugins', label: 'Plugins' },
		{ value: 'name', label: 'Name' }
	];
	let order = 'week';

	$: ({ categories, typical, dataDate } = data.metrics);
	$: first = categories[0];
	const describe = ({ id, value, change }: PeriodTile, { during, before }: PeriodWords) => ({
		href: `/categories/${id}`,
		note: change === null ? '' : percentText(change),
		detail: `${formatCount(value)} downloads ${during}${change === null ? '' : `, ${percentText(change)} on ${before}`}`,
		hint: 'Open this category'
	});

	const LINE_RANGES: Range[] = ['quarter', 'half', 'year', 'all'];
	const LINE_TITLES: Partial<Record<Range, string>> = {
		quarter: 'The last three months',
		half: 'The last six months',
		year: 'The last twelve months',
		all: 'All time'
	};
	/** The page holds six months, and the rest is fetched when someone picks another period */
	let lineRange: Range = 'half';
	let drawnRange: Range = 'half';
	let allLines: CategoryLines | undefined;
	let linesFailed = false;
	$: pickLines(lineRange);
	async function pickLines(next: Range) {
		if (next === drawnRange) return;
		linesFailed = false;
		if (next !== 'half' && !allLines) {
			try {
				const response = await fetch(`${PAGE_DATA_PATH}/periods/category-lines.json`);
				if (!response.ok) throw new Error(String(response.status));
				allLines = await response.json();
			} catch {
				if (lineRange !== next) return;
				linesFailed = true;
				lineRange = drawnRange;
				return;
			}
			if (lineRange !== next) return;
		}
		drawnRange = next;
	}
	const lineOf = (id: string, weeks: number[], range: Range, lines: CategoryLines | undefined) => {
		if (range === 'half' || !lines) return weeks;
		return range === 'all' ? lines[id] : lines[id].slice(-RANGE_DAYS[range as Period] / 7);
	};
	$: sorted = [...categories].sort((a, b) => {
		if (order === 'name') return a.name.localeCompare(b.name);
		if (order === 'plugins') return b.pluginCount - a.pluginCount;
		if (order === 'change') return (b.change ?? -1) - (a.change ?? -1);
		return b.value - a.value;
	});

	// Calculate totals for schema
	const { totalPlugins, totalDownloads } = data.metrics;

	const schemaLd = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		name: 'Obsidian plugin categories',
		description:
			'Browse and analyze Obsidian plugins by category. Track downloads, trends, and discover plugins across different categories.',
		numberOfItems: totalPlugins,
		mainEntity: {
			'@type': 'Dataset',
			name: 'Obsidian Plugin Categories',
			description: `Statistical data for ${totalPlugins} plugins with ${totalDownloads} total downloads`,
			creator: {
				'@type': 'Organization',
				name: 'System 3'
			}
		},
		itemListElement: data.metrics.categories.map((category: any) => ({
			'@type': 'ItemList',
			name: category.name,
			description: category.description,
			numberOfItems: category.pluginCount,
			url: `https://observatory.md/categories/${category.id}`
		}))
	};

	const schemaString = JSON.stringify(schemaLd);
</script>

<PageMeta
	title="Obsidian plugin categories | Observatory"
	description="What people add to Obsidian: {formatCount(totalPlugins)} plugins in {categories.length} categories, with how much each is downloaded and which are growing."
	path="/categories"
/>
<svelte:head>
	<meta
		name="keywords"
		content="Obsidian plugins, plugin categories, plugin analytics, download statistics, plugin directory, plugin discovery"
	/>
	{@html `<script type="application/ld+json">${schemaString}</script>`}
</svelte:head>

<div class="container pb-12 pt-10">
	<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Plugin categories</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		<a class="text-link font-medium" href="/categories/{first.id}">{first.name}</a> had the most
		downloads in the week to
		<time datetime={dataDate}>{formatDate(dataDate, { month: 'long', day: 'numeric' })}</time>,
		among {categories.length} categories with {formatCount(totalPlugins)} plugins. A plugin can be in
		up to three categories and counts in full in each, so together they add up to more than that.
	</p>
	<p class="mb-4 mt-6 text-xs text-muted-foreground">
		Tiles are sized by downloads, including updates. Green ones grew on the period before and orange
		ones shrank, counting only the plugins that Obsidian counted in both. Gray ones have too many
		plugins that are newer than that. A total is too low when it missed a day of a plugin's counts.
	</p>
	<PeriodTreemap
		kind="categories"
		week={{ typical, tiles: categories }}
		end={dataDate}
		label="Categories by downloads"
		shape="full"
		{describe}
		share="map"
	/>

	<CategoryGrowth growth={data.metrics.growth} />

	<div class="mt-12 flex flex-wrap items-center justify-between gap-3">
		<h2 class="text-2xl font-semibold tracking-tight">
			{LINE_TITLES[drawnRange]} in each category
		</h2>
		<div class="flex flex-wrap gap-3">
			<RangePicker ranges={LINE_RANGES} bind:value={lineRange} />
			<SegmentedControl label="Order" options={ORDERS} bind:value={order} />
		</div>
	</div>
	{#if linesFailed}
		<p role="alert" class="mt-2 text-sm text-destructive">
			That period didn't load, so please pick it again.
		</p>
	{/if}
	<ul class="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
		{#each sorted as { id, name, description, pluginCount, value, change, weeks } (id)}
			{@const line = lineOf(id, weeks, drawnRange, allLines)}
			<li class="link-card flex flex-col">
				<h3 class="flex items-center gap-2 text-lg font-semibold">
					{#if categoryIcons[id]}
						<svelte:component
							this={categoryIcons[id]}
							class="h-5 w-5 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
					{/if}
					<a class="text-link cover-link" href="/categories/{id}">{name}</a>
				</h3>
				<p class="mt-1 line-clamp-2 text-sm text-muted-foreground">{description}</p>
				{#if data.subcategories[id].named.length}
					<!-- Above the link that covers the card -->
					<ul
						class="relative z-10 mt-3 flex flex-wrap gap-x-5 text-sm"
						aria-label="Subcategories of {name}"
					>
						{#each data.subcategories[id].named as one (one.id)}
							<li>
								<a
									class="text-link inline-block py-1"
									href={subcategoryLink(one)}>{one.name}</a
								>
							</li>
						{/each}
						{#if data.subcategories[id].more}
							<li>
								<a class="text-link inline-block py-1" href="/categories/{id}">{data.subcategories[id].more} more</a>
							</li>
						{/if}
					</ul>
				{/if}
				<div class="mt-auto flex items-end justify-between gap-4 pt-4">
					<p class="text-sm text-muted-foreground">
						<span class="block text-2xl font-semibold tabular-nums text-foreground"
							>{formatCount(value)}</span
						>
						downloads this week{change === null ? '' : `, ${percentText(change)}`}
						<span class="block">{formatCount(pluginCount)} plugins</span>
					</p>
					<div class="relative z-10">
						<Sparkline
							counts={line}
							width={112}
							height={44}
							describe={(index) => ({
								...describeWeek(line[index], dataDate, line.length - 1 - index),
								hint: `Open ${name}`
							})}
							href={() => `/categories/${id}`}
						/>
					</div>
				</div>
			</li>
		{/each}
	</ul>
</div>
