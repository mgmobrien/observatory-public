<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PluginScatter from '$lib/downloads/PluginScatter.svelte';
	import Treemap from '$lib/downloads/Treemap.svelte';
	import { TILE_TONES } from '$lib/downloads/tile-tones';
	import { dateTicks, formatCount, longDate, shortDate } from '$lib/downloads/axis';
	import { toDay } from '$lib/downloads/series';
	import { CHART_STARS, SORTS, unlistedNote, type Sort } from '$lib/unlisted';

	export let data;

	$: ({ query, sort, category, categories, checkedAt, looked, total, betas, withBrat, found, plugins } = data);
	$: from = data.dots.reduce((first, { released }) => (released < first ? released : first), checkedAt);
	$: place = (date: string) => 1 + ((toDay(date) - toDay(from)) / Math.max(1, toDay(checkedAt) - toDay(from))) * 98;
	$: dots = data.dots.map(({ repo, name, stars, released, beta }) => ({
		id: repo,
		name,
		value: stars,
		x: place(released),
		highlight: !!beta,
		href: `https://github.com/${repo}`,
		note: `stars, latest release ${longDate(released)}`
	}));
	$: asked = { query, sort, category: category?.id };
	$: tiles = categories.map((tile, i) => {
		const chosen = tile.id === category?.id;
		return {
			...tile,
			href: address({ ...asked, category: chosen ? undefined : tile.id }),
			note: formatCount(tile.value),
			detail: `${formatCount(tile.value)} ${tile.value === 1 ? 'plugin' : 'plugins'}`,
			hint: chosen ? 'Show all categories' : 'List only these',
			tone: `${TILE_TONES[i % TILE_TONES.length]} text-white ${category && !chosen ? 'opacity-40' : ''}`
		};
	});
	$: recent = data.dots.filter(({ released }) => toDay(checkedAt) - toDay(released) <= 365).length;

	const sorts = Object.entries(SORTS) as Array<[Sort, string]>;
	interface Asked {
		query: string;
		sort: Sort;
		category?: string;
		all?: boolean;
	}
	const address = ({ query, sort, category, all }: Asked) => {
		const params = new URLSearchParams();
		if (category) params.set('category', category);
		if (query) params.set('q', query);
		if (sort !== 'stars') params.set('sort', sort);
		if (all) params.set('all', '1');
		return `/unlisted${params.size ? `?${params}` : ''}#list`;
	};

	const title = "Obsidian plugins that aren't in the store | Observatory";
	$: description = `${formatCount(total)} Obsidian plugins that are only on GitHub, with their makers, stars and latest releases. Obsidian hasn't reviewed them.`;
</script>

<PageMeta {title} {description} path="/unlisted" />

<div class="container pb-12 pt-10">
	<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		{formatCount(total)} Obsidian plugins that you won't find in Obsidian's store
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		Their makers have plugins in the store too, but share these only on GitHub, and {formatCount(betas)} are described
		as a beta. Obsidian hasn't reviewed any of them, so read a plugin's page on GitHub before you install it. For
		{formatCount(withBrat)} of them, that page mentions <a class="text-link" href="/plugins/obsidian42-brat">BRAT</a>, a
		plugin that installs others from GitHub.
	</p>

	<section class="mt-8 scroll-mt-20" id="kinds" aria-labelledby="kinds-title">
		<div class="flex items-start justify-between gap-4">
			<div>
				<h2 id="kinds-title" class="text-2xl font-semibold tracking-tight">What they are for</h2>
				<p class="mt-1 max-w-3xl text-sm text-muted-foreground">
					Pick a category to list only its plugins. The larger the tile, the more plugins it has, and a plugin can be
					in up to three.
				</p>
			</div>
			<ShareButton chart="kinds" />
		</div>
		<div class="mt-4">
			<Treemap label="Plugins outside the store by category" {tiles} shape="flat" />
		</div>
	</section>

	<section class="mt-14" aria-labelledby="chart-title">
		<div class="flex items-start justify-between gap-4">
			<div>
				<h2 id="chart-title" class="text-2xl font-semibold tracking-tight">Stars and latest releases</h2>
				<p class="mt-1 max-w-3xl text-sm text-muted-foreground">
					Each dot is a plugin with {CHART_STARS} or more stars on GitHub. It stands higher with more stars, and further
					right when its latest release is more recent. {formatCount(recent)} of these {formatCount(dots.length)} had a release
					in the last 12 months.
				</p>
			</div>
			<ShareButton chart="stars" />
		</div>
		<div class="mt-4 h-[30rem]">
			<PluginScatter
				label="Plugins outside the store by stars on GitHub and the day of their latest release"
				{dots}
				clear
				colors={{ orange: 'Described as a beta', blue: 'Others' }}
				wide={{ width: 1200, height: 430, letter: 7.2, count: 24 }}
			>
				<div slot="axis">
					<div class="relative h-4">
						{#each dateTicks(from, checkedAt) as { date, label } (date)}
							<span
								class="absolute whitespace-nowrap {place(date) > 95 ? '-translate-x-full' : '-translate-x-1/2'}"
								style="left:{place(date)}%">{label}</span
							>
						{/each}
					</div>
					<p class="mt-1 text-center">Day of the latest release</p>
				</div>
			</PluginScatter>
		</div>
	</section>

	<section class="mt-14 scroll-mt-20" id="list" aria-labelledby="list-title">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<h2 id="list-title" class="text-2xl font-semibold tracking-tight">
				{#if query}
					{found === 1 ? '1 plugin matches' : `${formatCount(found)} plugins match`} “{query}”{category ? ` in ${category.name}` : ''}
				{:else if plugins.length < found}
					The {plugins.length} with {sort === 'stars' ? 'the most stars' : 'the latest releases'}{category
						? ` in ${category.name}`
						: ''}
				{:else}
					{#if category}{formatCount(found)} in {category.name}{:else}All {formatCount(found)} plugins{/if}
				{/if}
			</h2>
			<form class="flex gap-2" action="/unlisted#list">
				{#if category}<input type="hidden" name="category" value={category.id} />{/if}
				{#if sort !== 'stars'}<input type="hidden" name="sort" value={sort} />{/if}
				<input
					class="h-11 w-56 rounded-lg border bg-background px-3 text-sm"
					type="search"
					name="q"
					value={query}
					placeholder="Name, purpose or maker"
					aria-label="Find a plugin that isn't in the store"
				/>
				<button class="link-button">Find</button>
			</form>
		</div>
		<p class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
			{#each sorts as [id, label] (id)}
				<a
					class={id === sort ? 'font-semibold underline underline-offset-4' : 'text-link'}
					aria-current={id === sort ? 'true' : undefined}
					data-sveltekit-noscroll
					href={address({ ...asked, sort: id })}>{label}</a
				>
			{/each}
			{#if query || category}<a class="text-link" data-sveltekit-noscroll href="/unlisted#list">Back to all {formatCount(total)}</a>{/if}
		</p>
		<ul class="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
			{#each plugins as plugin (plugin.repo)}
				<li class="link-card flex flex-col">
					<div class="flex items-baseline justify-between gap-4">
						<h3 class="min-w-0 break-words font-semibold">
							<a class="text-link cover-link" rel="nofollow" href="https://github.com/{plugin.repo}">{plugin.name}</a>
						</h3>
						{#if plugin.stars}
							<span class="shrink-0 text-sm tabular-nums"
								>{formatCount(plugin.stars)} {plugin.stars === 1 ? 'star' : 'stars'}</span
							>
						{/if}
					</div>
					<p class="mt-1 text-sm text-muted-foreground">
						by <span class="relative z-10"><MakerName name={plugin.maker.name} maker={plugin.maker.login} /></span>
					</p>
					{#if plugin.description}<p class="mt-1 line-clamp-3 break-words text-sm">{plugin.description}</p>{/if}
					<p class="mt-auto pt-3 text-xs text-muted-foreground">
						{#each plugin.categories as { id, name }, i (id)}{i ? ', ' : ''}<a
								class="relative z-10 text-link"
								href="/categories/{id}">{name}</a
							>{/each}
						{#if plugin.categories.length}<br />{/if}
						{[plugin.released && `Released ${shortDate(plugin.released)}`, unlistedNote(plugin)].filter(Boolean).join(', ')}
					</p>
				</li>
			{/each}
		</ul>
		{#if plugins.length < found}
			<a class="link-button mt-6" data-sveltekit-noscroll href={address({ ...asked, all: true })}
				>Show all {formatCount(found)}</a
			>
		{/if}
	</section>

	<p class="mt-10 max-w-3xl text-sm text-muted-foreground">
		We look through the public repositories of people who have a plugin in the store, so plugins by anyone else are
		missing here.
		{#if looked.makers < looked.of * 0.99}
			So far that is {formatCount(looked.makers)} of {formatCount(looked.of)} makers, and we add more every night.
		{/if}
		A plugin is included when it has a description and a readme that explains it, and when it can be installed from a
		release or with BRAT. Names and descriptions are the words of their makers. The newest numbers are from
		{longDate(checkedAt)}, and a star is a bookmark on GitHub, not an install.
	</p>
</div>
