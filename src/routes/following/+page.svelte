<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import AddPlugins from '$lib/components/observatory/Following/AddPlugins.svelte';
	import FollowedList from '$lib/components/observatory/Following/FollowedList.svelte';
	import { longDate } from '$lib/downloads/axis';
	import {
		followingHeadline,
		readPicks,
		RELEASE_DAYS,
		unpackFollowing,
		writePicks,
		type FollowingData
	} from '$lib/following';
	import { PAGE_DATA_PATH } from '$lib/page-data';

	export let data;

	let picks: string[] = [];
	/** The list as it was when the page opened, which is what a bookmark holds */
	let opened = '';
	let everyPlugin: FollowingData | null = null;
	let loading: Promise<void> | null = null;
	let failed = false;
	/** What a paste did, shown above the list it changed */
	let notice = '';
	let copied: 'yes' | 'failed' | null = null;

	$: byId = new Map(everyPlugin?.plugins.map((plugin) => [plugin.id, plugin]));
	$: followed = picks.flatMap((id) => byId.get(id) ?? []);
	$: unknown = everyPlugin ? picks.filter((id) => !byId.has(id)) : [];
	$: changed = writePicks(picks) !== opened;

	function load() {
		loading ??= fetch(`${PAGE_DATA_PATH}/following.json`)
			.then(async (response) => {
				if (!response.ok) throw new Error(`Status ${response.status}`);
				everyPlugin = unpackFollowing(await response.json());
				failed = false;
			})
			.catch(() => {
				failed = true;
				loading = null;
			});
	}

	function change(ids: string[]) {
		picks = ids;
		copied = null;
		notice = '';
		replaceState(writePicks(ids) || location.pathname, {});
		if (ids.length) load();
	}
	const add = (ids: string[]) => change([...new Set([...picks, ...ids])]);
	const remove = (id: string) => change(picks.filter((pick) => pick !== id));

	function readAddress() {
		const read = readPicks(location.hash);
		if (!read.length && location.hash && picks.length) {
			// "Skip to content" replaced the list in the address
			replaceState(writePicks(picks), {});
			return;
		}
		picks = read;
		opened = writePicks(read);
		if (read.length) load();
	}

	const showList = () => window.scrollTo({ top: 0 });
	function pastedList(text: string) {
		notice = text;
		showList();
	}

	// A link to a part of the page would replace the list in the address
	function findMore() {
		document.getElementById('follow-search')?.focus();
	}

	async function copyAddress() {
		try {
			await navigator.clipboard.writeText(location.href);
			copied = 'yes';
		} catch {
			copied = 'failed';
		}
	}

	onMount(() => {
		readAddress();
		document.documentElement.classList.remove('has-picks');
	});

	const title = 'Follow your Obsidian plugins | Observatory';
	const description =
		'Pick the Obsidian plugins you use and bookmark one page that shows their new versions and downloads. It needs no account, and your list stays in your browser.';

	// Runs before the page is drawn, so that someone with a list never sees the example first
	const hideExample = `<script>if (location.hash.startsWith('#plugins=')) document.documentElement.classList.add('has-picks')</${'script'}>`;
</script>

<svelte:window on:hashchange={readAddress} />

<PageMeta {title} {description} path="/following" />
<svelte:head>
	{@html hideExample}
</svelte:head>

<!-- Preloading a link would tell us which plugins are on the list -->
<div class="container pb-12 pt-10" data-sveltekit-preload-data="off" data-sveltekit-preload-code="off">
	{#if picks.length}
		<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
			{#if everyPlugin && followed.length}
				{followingHeadline(followed, everyPlugin.dataDate)}
			{:else}
				The plugins you follow
			{/if}
		</h1>
		<p class="break-words font-medium {notice ? 'mt-4' : ''}" role="status">{notice}</p>
		{#if everyPlugin}
			<p class="mt-3 max-w-3xl text-muted-foreground">
				Each dot is a day with a new version in the last {RELEASE_DAYS} days, and the green ones are from the
				week to {longDate(everyPlugin.dataDate)}. The page is updated daily, and you can
				<button type="button" class="text-link" on:click={findMore}>follow more plugins</button>.
			</p>
			{#if followed.length}
				<div class="mt-7">
					<FollowedList plugins={followed} dataDate={everyPlugin.dataDate} {remove} />
				</div>
			{/if}
			<p class="mt-3 text-sm text-muted-foreground">
				A version is dated by the day it first appeared in Obsidian's counts, which can be a day or two
				after its release. Downloads include updates.
			</p>
			{#each unknown as id (id)}
				<p class="mt-3 text-sm">
					We don't know a plugin with the id “{id}”, so you may want to
					<button type="button" class="text-link" on:click={() => remove(id)}>remove it</button>.
				</p>
			{/each}
		{:else if failed}
			<p class="mt-4">
				Your list is safe in the address, but the plugin data didn't load.
				<button type="button" class="text-link" on:click={load}>Try again</button>
			</p>
		{:else}
			<p class="mt-4 text-muted-foreground" role="status">Loading your plugins…</p>
		{/if}

		<div
			class="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border p-5 {changed
				? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/40'
				: ''}"
			data-testid="keep-list"
		>
			<p class="max-w-2xl">
				{#if changed && opened}
					<strong class="font-semibold">Your list has changed, so bookmark this page again.</strong> An
					older bookmark still opens the list as it was.
				{:else}
					<strong class="font-semibold">Bookmark this page to come back to your list.</strong> The list is
					part of the page's address, so we never
					receive the list itself. As on any site, we do see which plugin pages you open.
				{/if}
			</p>
			<div class="flex items-center">
				<span class="text-sm {copied ? 'mr-3' : ''}" aria-live="polite"
					>{copied === 'yes'
						? 'Copied'
						: copied === 'failed'
							? 'Please copy it from the address bar'
							: ''}</span
				>
				<button type="button" class="link-button" on:click={copyAddress}>Copy the address</button>
			</div>
		</div>

	{:else}
		<p class="loading-list text-muted-foreground" role="status">Loading your plugins…</p>
		<div class="example">
			<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
				Follow the plugins you use
			</h1>
			<p class="mt-3 max-w-3xl text-lg text-muted-foreground">
				Pick your plugins and bookmark the page you get. Whenever you open it, you'll see which of them
				have a new version and how their downloads are doing. There is no account, and your list stays in
				your browser.
			</p>
		</div>
	{/if}

	<!-- One copy for both views, so that adding the first plugin doesn't reset it -->
	<section class={picks.length ? 'mt-12' : 'mt-8'} aria-label="Add plugins">
		{#if picks.length}
			<h2 class="mb-5 text-2xl font-semibold tracking-tight">Follow more plugins</h2>
		{/if}
		<AddPlugins
			plugins={everyPlugin?.plugins ?? null}
			{picks}
			{failed}
			{load}
			{add}
			{pastedList}
			{showList}
		/>
	</section>

	{#if !picks.length}
		<div class="example">
			<section class="mt-12" aria-labelledby="example">
				<h2 id="example" class="text-2xl font-semibold tracking-tight">
					An example with {data.example.plugins.length} popular plugins
				</h2>
				<p class="mb-5 mt-1 text-muted-foreground">
					Each dot is a day with a new version, and the green ones are from this week.
				</p>
				<FollowedList plugins={data.example.plugins} dataDate={data.example.dataDate} />
			</section>
		</div>
	{/if}
</div>

<style>
	.loading-list,
	:global(.has-picks) .example {
		display: none;
	}
	:global(.has-picks) .loading-list {
		display: block;
	}
</style>
