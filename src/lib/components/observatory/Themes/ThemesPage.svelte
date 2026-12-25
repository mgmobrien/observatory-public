<script lang="ts">
	// /themes, and the same page for one color
	import { onMount } from 'svelte';
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import { PAGE_DATA_PATH } from '$lib/page-data';
	import { families, IN_CHART, modesText, type Family, type ThemesData } from '$lib/themes';
	import ColorChart from './ColorChart.svelte';
	import ThemeCard from './ThemeCard.svelte';
	import ThemePictures from './ThemePictures.svelte';

	export let data: ThemesData;
	export let family: Family | undefined = undefined;

	const STEP = 48;
	const MODE_OPTIONS: Array<{ value: 'any' | 'dark' | 'light'; label: string }> = [
		{ value: 'any', label: 'Any mode' },
		{ value: 'dark', label: 'Has dark' },
		{ value: 'light', label: 'Has light' }
	];

	let mode: 'any' | 'dark' | 'light' = 'any';
	let query = '';
	let shown = STEP;
	/** A page for one color holds all of its themes. The others get the rest once someone needs them. */
	let all: ThemesData['themes'] | null = null;
	let problem = false;
	let ready = false;

	$: chart = data.themes.filter(({ rank }) => rank <= IN_CHART);
	$: own = family ? data.themes.filter((theme) => theme.family === family?.id) : (all ?? data.themes);
	$: words = query.trim().toLowerCase();
	$: found = own.filter(
		({ name, author, modes }) =>
			(mode === 'any' || modes.includes(mode)) &&
			(!words || name.toLowerCase().includes(words) || author.toLowerCase().includes(words))
	);
	$: complete = !!family || !!all;
	$: count = complete || words || mode !== 'any' ? found.length : data.total;
	$: if (ready && (words || mode !== 'any')) loadAll();
	$: if (words || mode) shown = STEP;

	let picked = data.themes[0];
	/** Going from one color to another keeps this page and only changes its data */
	$: open(family);
	function open(color: Family | undefined) {
		picked = data.themes.find((theme) => !color || theme.family === color.id) ?? data.themes[0];
		query = '';
		mode = 'any';
	}

	onMount(() => (ready = true));

	let loading: Promise<void> | undefined;
	function loadAll() {
		if (complete) return;
		loading ??= fetch(`${PAGE_DATA_PATH}/all-themes.json`)
			.then((response) => {
				if (!response.ok) throw new Error(`${response.status}`);
				return response.json();
			})
			.then((every: ThemesData) => {
				all = every.themes;
				problem = false;
			})
			.catch(() => {
				problem = true;
				loading = undefined;
			});
		return loading;
	}

	async function more() {
		await loadAll();
		shown += STEP * 2;
	}

	const COLOR_LINK = 'inline-flex min-h-10 items-center gap-2 border-b-2 font-medium transition-colors';
	const PICKED = 'border-emerald-600 text-foreground dark:border-emerald-500';
	const OTHER = 'border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground';
</script>

<div class="container pb-12 pt-10">
	<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		<slot name="title" />
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		<slot />
		Each dot below is one of the {IN_CHART} most downloaded themes, in its main color and larger when it has more
		downloads.
	</p>

	<nav class="mt-5 flex flex-wrap gap-x-5 text-sm" aria-label="Themes by color">
		<a
			class="{COLOR_LINK} {family ? OTHER : PICKED}"
			href="/themes"
			data-sveltekit-noscroll
			aria-current={family ? undefined : 'page'}>All</a
		>
		{#each families as { id, name, sample } (id)}
			<a
				class="{COLOR_LINK} {family?.id === id ? PICKED : OTHER}"
				href="/themes/{id}"
				data-sveltekit-noscroll
				aria-current={family?.id === id ? 'page' : undefined}
			>
				<span class="h-3 w-3 rounded-full" style="background:{sample}"></span>
				{name}
				<span class="font-normal tabular-nums text-muted-foreground">{data.families[id]}</span>
			</a>
		{/each}
	</nav>

	<section class="mt-5" data-chart aria-label="Themes by color and downloads">
		<div class="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
			<div class="flex flex-col justify-center">
				<ColorChart themes={chart} {family} bind:picked />
			</div>
			<div class="flex flex-col" aria-live="off" data-picked>
				<div class="h-32 overflow-hidden rounded-lg border lg:h-40"><ThemePictures theme={picked} /></div>
				<div class="flex flex-1 flex-col pt-4">
					<h2 class="text-lg font-semibold"><a class="text-link" href="/themes/{picked.id}">{picked.name}</a></h2>
					<p class="text-sm text-muted-foreground">
						by <MakerName name={picked.author} maker={picked.maker} />
					</p>
					<p class="mt-3 text-sm">
						<span class="text-2xl font-semibold tabular-nums"
							>{picked.downloads === null ? '–' : formatCount(picked.downloads)}</span
						> downloads
					</p>
					<p class="mt-1 text-sm text-muted-foreground">
						Number {picked.rank} of {formatCount(data.total)} · {modesText(picked.modes)}
					</p>
					<div class="mt-4 flex flex-wrap gap-x-6 gap-y-2 lg:mt-auto lg:pt-4">
						<a class="link-button link-button-main" href="/themes/{picked.id}">See this theme</a>
						<a class="link-button" href="obsidian://show-theme?name={encodeURIComponent(picked.name)}">Open in Obsidian</a>
					</div>
				</div>
			</div>
		</div>
		{#if !family}<div class="-ml-2 mt-3"><ShareButton chart="colors" /></div>{/if}
	</section>

	<section class="mt-12 scroll-mt-20" id="list" aria-labelledby="list-title">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<h2 id="list-title" class="text-2xl font-semibold tracking-tight" aria-live="polite">
				{formatCount(count)}
				{family ? `${family.id} ` : ''}{count === 1 ? 'theme' : 'themes'}, most downloaded first
			</h2>
			<div class="flex flex-wrap items-center gap-3">
				<SegmentedControl label="Dark or light" options={MODE_OPTIONS} bind:value={mode} />
				<input
					class="h-11 w-56 rounded-lg border bg-background px-3 text-sm"
					type="search"
					bind:value={query}
					placeholder="Theme or maker"
					aria-label="Find a theme by its name or maker"
				/>
			</div>
		</div>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			Each small window shows sample text in the theme's own colors, in dark and light mode if it has both. Open a theme
			to see how it looks in Obsidian.
		</p>
		{#if problem}
			<p class="mt-4 text-sm" role="alert">
				The rest of the list didn't load, but you can
				<button class="text-link" on:click={loadAll}>try again</button>.
			</p>
		{/if}
		<div class="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
			{#each found.slice(0, shown) as theme (theme.name)}
				<ThemeCard {theme} />
			{:else}
				<p class="text-muted-foreground">No theme matches that.</p>
			{/each}
		</div>
		{#if count > shown}
			<button class="link-button mt-6" on:click={more}>Show more themes</button>
		{/if}
	</section>

	<section class="mt-12 max-w-3xl text-sm text-muted-foreground" aria-labelledby="about-title">
		<h2 id="about-title" class="text-base font-medium text-foreground">Where this comes from</h2>
		<p class="mt-2">
			The list and the downloads are Obsidian's, read on {longDate(data.date.slice(0, 10))}. Downloads are all-time
			totals, and one person can count more than once. A theme with many downloads can also simply be an old one.
		</p>
		<p class="mt-2">
			We drew the small windows ourselves, with the colors in each theme's style sheet and its settings unchanged.
			The pictures on each theme's own page come from Obsidian, so they also show its fonts and spacing. The main color is the one that most of its
			buttons, links, headings, tags, bold text and tinted backgrounds share, or the one it is named after. Themes
			that are mostly gray, or that follow the accent color you set in Obsidian, are on none of the color pages.
			Many themes let you pick another color in their settings.
		</p>
		<p class="mt-2">
			Agents can read <a class="text-link" href="/themes.md" data-sveltekit-reload>the whole list as Markdown</a>.
		</p>
	</section>
</div>
