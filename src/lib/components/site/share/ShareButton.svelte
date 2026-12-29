<script lang="ts">
	// Shares the page, or one chart on it when `chart` names one (src/lib/share.ts lists them). A link
	// to a chart opens the page at this button's section.
	import Share2 from 'lucide-svelte/icons/share-2';
	import { onDestroy, onMount, type ComponentType } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/stores';
	import { creditOf } from '$lib/chart-credits';
	import type SharePanel from './SharePanel.svelte';
	import { askedOf, chartPath, pagePath, readChartPath, type ShareChoice } from '$lib/share';

	export let chart: string | undefined = undefined;
	/** What the reader picked on the chart, so that others see the same */
	export let choice: ShareChoice = {};

	let button: HTMLButtonElement;
	let panel: HTMLElement | undefined;
	let opened: SharePanel | undefined;
	let open = false;
	let failed = false;
	let title = '';
	/** Every page has a share button and few visitors press it, so what it opens loads as the pointer arrives */
	let Panel: ComponentType<SharePanel> | null = null;
	/** Fetched when someone wants to embed a chart, which most readers never do */
	let Builder: ComponentType | null = null;
	let embedding = false;

	$: path = pagePath($page.url.pathname);
	$: credit = chart ? creditOf(path, chart) : undefined;

	/** The nearest part of the page that is about this chart. `data-chart` marks one inside a larger section. */
	const section = () => button.closest<HTMLElement>('[data-chart], section, figure');

	onMount(() => {
		if (!chart) return;
		const around = section();
		const touch = () => (touched = true);
		const events = ['pointerdown', 'click', 'keydown', 'input', 'change'] as const;
		for (const event of events) around?.addEventListener(event, touch, true);
		const asked = askedOf(chart);
		// The address says something else than how the page opens, so going back to that is a change too
		if (asked) kept = null;
		// A page can have several of these charts, which their view tells apart
		const leave = asked && (chart !== 'apart' || !asked.view || asked.view === choice.view) ? arrive() : undefined;
		return () => {
			for (const event of events) around?.removeEventListener(event, touch, true);
			leave?.();
		};
	});

	/**
	 * The address of the page follows what the reader changes on a chart, so that it can be shared as
	 * it is. It names one chart, the one that was changed last. A chart that is as the page opened
	 * with it needs no address of its own.
	 */
	const atFirst = chart ? chartPath('', chart, choice) : '';
	let kept: string | null = atFirst;
	/** Set once the reader does something here. Until then, a change comes from the link or from loading. */
	let touched = false;
	let writing: ReturnType<typeof setTimeout> | undefined;
	$: if (chart && touched) keep(chartPath('', chart, choice));
	function keep(now: string) {
		if (now === kept) return;
		kept = now;
		clearTimeout(writing);
		// Browsers refuse too many in a row, as when someone drags a slider
		writing = setTimeout(() => {
			if (now !== atFirst) return replaceState(chartPath(path, chart!, choice), $page.state);
			if (readChartPath(location.pathname)?.chart === chart) replaceState(path + (path === $page.url.pathname ? $page.url.search : ''), $page.state);
		}, 200);
	}
	onDestroy(() => clearTimeout(writing));

	/** Brings the chart that the link named into view, again when the page has fully loaded */
	function arrive() {
		const target = section();
		if (!target) return;
		let moved = false;
		const stop = () => (moved = true);
		const show = () => {
			if (moved) return;
			// Below the bar at the top
			window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - 88 });
		};
		const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
		for (const event of events) addEventListener(event, stop, { once: true, passive: true });
		addEventListener('load', show, { once: true });
		requestAnimationFrame(show);
		const later = setTimeout(show, 600);
		target.classList.add('shared-chart');
		return () => {
			clearTimeout(later);
			removeEventListener('load', show);
			for (const event of events) removeEventListener(event, stop);
		};
	}

	const load = async () => (Panel ??= (await import('./SharePanel.svelte')).default);
	const loadAhead = () => load().catch(() => {});

	function toggle() {
		if (open) return close();
		title =
			(chart ? section() : document.querySelector('main'))
				?.querySelector('h1, h2, h3')
				?.textContent?.replace(/\s+/g, ' ')
				.trim() || document.title;
		open = true;
		load().catch(() => (failed = true));
	}
	function close(returnFocus = true) {
		open = false;
		if (returnFocus) button.focus({ preventScroll: true });
	}

	async function embed() {
		try {
			Builder ??= (await import('./EmbedBuilder.svelte')).default;
			close(false);
			embedding = true;
		} catch {
			opened?.fail('That didn’t load, so please check your connection and try again.');
		}
	}
</script>

<svelte:window
	on:keydown={(event) => open && event.key === 'Escape' && close()}
	on:click={(event) => {
		const { target } = event;
		if (open && target instanceof Node && target.isConnected && !panel?.contains(target) && !button.contains(target))
			close(false);
	}}
/>

<div class="relative shrink-0 text-base font-normal tracking-normal text-foreground" data-share={chart ?? 'page'}>
	{#if credit}
		<span class="mr-1 text-sm text-muted-foreground max-sm:float-left max-sm:mt-2 max-sm:max-w-28 max-sm:text-right max-sm:text-xs" data-credit
			>Chart by <a class="text-link" href={credit.link} target="_blank" rel="noopener">{credit.name}</a></span
		>
	{/if}
	<button
		bind:this={button}
		type="button"
		class="-mr-2 grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
		aria-expanded={open}
		aria-label={chart ? 'Share or embed this chart' : 'Share this page'}
		title={chart ? 'Share or embed' : 'Share'}
		on:pointerenter={loadAhead}
		on:focus={loadAhead}
		on:click={toggle}><Share2 class="h-4 w-4" aria-hidden="true" /></button
	>

	{#if open && failed}
		<!-- Browsers remember that a script failed and don't ask for it again until the page reloads -->
		<p
			bind:this={panel}
			role="alert"
			class="absolute right-0 top-11 z-50 w-64 rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-xl"
		>
			This didn't load, so please check your connection.
			<button type="button" class="text-link" on:click={() => location.reload()}>Reload the page</button>
		</p>
	{:else if open && Panel}
		<svelte:component
			this={Panel}
			bind:this={opened}
			bind:panel
			{path}
			{chart}
			{choice}
			{title}
			on:close={() => close()}
			on:embed={embed}
		/>
	{/if}

	{#if Builder && embedding && chart}
		<svelte:component
			this={Builder}
			{path}
			{chart}
			{choice}
			{title}
			on:close={() => {
				embedding = false;
				button.focus({ preventScroll: true });
			}}
		/>
	{/if}
</div>
