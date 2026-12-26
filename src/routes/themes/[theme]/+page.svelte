<script lang="ts">
	import ThemeCard from '$lib/components/observatory/Themes/ThemeCard.svelte';
	import ThemePhotographs from '$lib/components/observatory/Themes/ThemePhotographs.svelte';
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import { COLOR_NAMES, families, MODES, modesText } from '$lib/themes';

	export let data;

	$: ({ theme, total, left, rankInFamily, photographed, similar, others } = data);
	$: family = families.find(({ id }) => id === theme.family);
	$: downloads = theme.downloads === null ? null : formatCount(theme.downloads);
	$: modes = modesText(theme.modes).toLowerCase();
	$: pictured = photographed?.pictures.length ? photographed : undefined;
	$: palettes = MODES.flatMap((mode) => (data.colors[mode] ? [{ mode, colors: data.colors[mode] }] : []));
	$: fonts = Object.entries(pictured?.fonts ?? {});
	$: description = `See ${theme.name}, an Obsidian theme by ${theme.author}, ${
		theme.modes.length === 2 ? 'in dark and light mode' : `in ${theme.modes[0]} mode`
	}. ${downloads ? `It has ${downloads} downloads, and its` : 'Its'} page shows its colors, its fonts and themes that look like it.`;
</script>

<PageMeta title="{theme.name}: Obsidian theme by {theme.author} | Observatory" {description} path="/themes/{theme.id}" />
<svelte:head>
	<link rel="alternate" type="text/markdown" href="/themes/{theme.id}.md" />
</svelte:head>

<div class="container pb-12 pt-10">
	{#if left}
		<p class="mb-6 font-medium">
			This theme is no longer in Obsidian's list, so you can't install it from inside Obsidian.
		</p>
	{/if}
	<div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
		<div>
			<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{theme.name}</h1>
			<p class="mt-2 text-muted-foreground">
				An Obsidian theme by <MakerName name={theme.author} maker={theme.maker} />
			</p>
			{#if !left}
				<p class="mt-3">
					{#if downloads}
						<span class="text-2xl font-semibold tabular-nums">{downloads}</span> downloads
						<span class="text-muted-foreground">· number {theme.rank} of {formatCount(total)} themes</span>
					{:else}
						<span class="text-muted-foreground">Obsidian has no download count for it yet</span>
					{/if}
				</p>
			{/if}
		</div>
		<div class="flex flex-wrap gap-x-6 gap-y-2">
			{#if !left}
				<a class="link-button link-button-main" href="obsidian://show-theme?name={encodeURIComponent(theme.name)}"
					>Open in Obsidian</a
				>
			{/if}
			<a class="link-button" href="https://github.com/{theme.repo}">View on GitHub</a>
		</div>
	</div>

	{#if pictured}
		{#key theme.id}
			<ThemePhotographs {theme} photographed={pictured} />
		{/key}
	{:else}
		<p class="mt-8 text-muted-foreground">
			We haven't taken pictures of this theme yet. Its maker shows it on
			<a class="text-link" href="https://github.com/{theme.repo}">GitHub</a>.
		</p>
	{/if}

	<div class="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
		{#if palettes.length}
			<section aria-labelledby="colors-title">
				<h2 id="colors-title" class="text-2xl font-semibold tracking-tight">Colors</h2>
				{#each palettes as { mode, colors }}
					<h3 class="mt-4 text-sm font-medium capitalize text-muted-foreground">{mode}</h3>
					<ul class="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
						{#each COLOR_NAMES as [part, name] (part)}
							<li class="flex items-center gap-3">
								<span class="h-10 w-10 shrink-0 rounded-md border" style="background:{colors[part]}"></span>
								<span class="text-sm leading-5"
									>{name}<br /><code class="text-xs text-muted-foreground">{colors[part]}</code></span
								>
							</li>
						{/each}
					</ul>
				{/each}
			</section>
		{/if}
		<section aria-labelledby="facts-title">
			<h2 id="facts-title" class="text-2xl font-semibold tracking-tight">Before you install it</h2>
			<ul class="mt-4 list-disc space-y-3 pl-5 text-sm leading-6">
				<li>It has {theme.modes.length === 2 ? 'a dark and a light mode' : `only a ${theme.modes[0]} mode`}.</li>
				{#if family}
					<li>
						Its main color is <a class="text-link" href="/themes/{family.id}">{family.id}</a>{#if !left}, and it is number
							{rankInFamily} of {formatCount(data.familyTotal ?? 0)} {family.id} themes by downloads{/if}.
					</li>
				{/if}
				{#if pictured?.settings}
					<li>
						It has settings of its own, such as other colors. They show up once you install the
						<a class="text-link" href="/plugins/obsidian-style-settings">Style Settings</a> plugin.
					</li>
				{/if}
				{#if fonts.length}
					<li>
						It asks for {#each fonts as [place, font], i}{i === 0 ? '' : i === fonts.length - 1 ? ' and ' : ', '}{font} for {place ===
							'heading'
								? 'headings'
								: place}{/each}. If the theme doesn't bring a font along and you don't have it, you see another one.
					</li>
				{/if}
				{#if !left}
					<li>
						To install it, open Settings, Appearance, Themes in Obsidian and search for “{theme.name}”. You can switch back there
						at any time, and your notes don't change.
					</li>
				{/if}
			</ul>
		</section>
	</div>

	{#if similar.length}
		<section class="page-part" aria-labelledby="similar-title">
			<h2 id="similar-title" class="text-2xl font-semibold tracking-tight">Themes with similar colors</h2>
			<div class="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
				{#each similar as other (other.id)}<ThemeCard theme={other} />{/each}
			</div>
		</section>
	{/if}
	{#if others.length}
		<section class="page-part" aria-labelledby="others-title">
			<h2 id="others-title" class="text-2xl font-semibold tracking-tight">More themes by {theme.author}</h2>
			<div class="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
				{#each others as other (other.id)}<ThemeCard theme={other} />{/each}
			</div>
		</section>
	{/if}

	<p class="mt-12 max-w-3xl text-sm text-muted-foreground">
		Downloads are Obsidian's all-time total, read on {longDate(data.date.slice(0, 10))}. We read the colors from the theme's
		style sheet with its settings unchanged. The small windows show sample text in each theme's colors.
	</p>
</div>
