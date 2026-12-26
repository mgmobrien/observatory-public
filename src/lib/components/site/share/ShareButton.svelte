<script lang="ts">
	// Shares the page, or one chart on it when `chart` names one (src/lib/share.ts lists them). A link
	// to a chart opens the page at this button's section. Nothing is loaded from the networks: they are
	// plain links, and the picture is our own.
	import Check from 'lucide-svelte/icons/check';
	import Code from 'lucide-svelte/icons/code';
	import Copy from 'lucide-svelte/icons/copy';
	import Download from 'lucide-svelte/icons/download';
	import Link from 'lucide-svelte/icons/link';
	import Share2 from 'lucide-svelte/icons/share-2';
	import X from 'lucide-svelte/icons/x';
	import { onDestroy, onMount, tick, type ComponentType } from 'svelte';
	import { version } from '$app/environment';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/stores';
	import { creditOf } from '$lib/chart-credits';
	import { SITE, askedOf, chartPath, pagePath, picturePath, readChartPath, type ShareChoice } from '$lib/share';

	export let chart: string | undefined = undefined;
	/** What the reader picked on the chart, so that others see the same */
	export let choice: ShareChoice = {};

	let button: HTMLButtonElement;
	let panel: HTMLElement;
	let open = false;
	let title = '';
	let done: 'link' | 'picture' | null = null;
	let problem = '';
	let canShare = false;
	let canCopyPictures = false;
	let loaded = false;
	/** Fetched when someone wants to embed a chart, which most readers never do */
	let Builder: ComponentType | null = null;
	let embedding = false;

	$: path = pagePath($page.url.pathname);
	$: credit = chart ? creditOf(path, chart) : undefined;
	$: address = SITE + (chart ? chartPath(path, chart, choice) : path === '/' ? '' : path);
	$: picture = picturePath(path, chart, choice, version.slice(0, 8));
	$: if (picture) loaded = false;
	$: text = encodeURIComponent(title);
	$: link = encodeURIComponent(address);
	$: networks = [
		{ name: 'X', href: `https://x.com/intent/post?text=${text}&url=${link}` },
		{ name: 'Bluesky', href: `https://bsky.app/intent/compose?text=${text}%20${link}` },
		{ name: 'Reddit', href: `https://www.reddit.com/submit?type=LINK&title=${text}&url=${link}` },
		{ name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${link}` },
		{ name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${link}` },
		{ name: 'WhatsApp', href: `https://wa.me/?text=${text}%20${link}` },
		{ name: 'Email', href: `mailto:?subject=${text}&body=${link}` }
	];

	/** The nearest part of the page that is about this chart. `data-chart` marks one inside a larger section. */
	const section = () => button.closest<HTMLElement>('[data-chart], section, figure');

	onMount(() => {
		canShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
		canCopyPictures = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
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
	const opened = chart ? chartPath('', chart, choice) : '';
	let kept: string | null = opened;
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
			if (now !== opened) return replaceState(chartPath(path, chart!, choice), $page.state);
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

	async function toggle() {
		if (open) return close();
		title =
			(chart ? section() : document.querySelector('main'))
				?.querySelector('h1, h2, h3')
				?.textContent?.replace(/\s+/g, ' ')
				.trim() || document.title;
		done = null;
		problem = '';
		open = true;
		await tick();
		panel.focus({ preventScroll: true });
		// The lower half of a chart near the end of the screen
		const { bottom } = panel.getBoundingClientRect();
		if (bottom > innerHeight) scrollBy({ top: bottom - innerHeight + 16, behavior: 'smooth' });
	}
	function close(returnFocus = true) {
		open = false;
		if (returnFocus) button.focus({ preventScroll: true });
	}

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(address);
			done = 'link';
			problem = '';
		} catch {
			problem = 'Your browser didn’t allow copying, so here is the link.';
		}
	}
	async function copyPicture() {
		try {
			// Handed over as a promise, because Safari only allows copying right after the click
			const png = fetch(picture).then((response) => {
				if (!response.ok) throw new Error(String(response.status));
				return response.blob();
			});
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
			done = 'picture';
			problem = '';
		} catch {
			problem = 'The picture couldn’t be copied, but you can download it.';
		}
	}
	async function embed() {
		try {
			Builder ??= (await import('./EmbedBuilder.svelte')).default;
			close(false);
			embedding = true;
		} catch {
			problem = 'That didn’t load, so please check your connection and try again.';
		}
	}
	async function shareSheet() {
		try {
			await navigator.share({ title, url: address });
			close();
		} catch {
			// Closed without sharing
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
		class="-mr-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-emerald-700 {chart ? 'max-sm:-my-0.5 max-sm:w-9 max-sm:justify-center max-sm:px-0' : ''} transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
		aria-expanded={open}
		aria-label={chart ? 'Share or embed this chart' : 'Share this page'}
		on:click={toggle}><Share2 class="h-4 w-4" aria-hidden="true" /><span class={chart ? 'max-sm:hidden' : ''}
			>{chart ? 'Share or embed' : 'Share'}</span
		></button
	>

	{#if open}
		<div
			bind:this={panel}
			tabindex="-1"
			role="dialog"
			aria-label={chart ? 'Share or embed this chart' : 'Share this page'}
			class="z-50 rounded-xl border bg-popover p-4 text-popover-foreground shadow-xl outline-none max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 sm:absolute sm:right-0 sm:top-11 sm:w-[25rem]"
		>
			<div class="mb-3 flex items-center justify-between gap-3">
				<p class="text-sm text-muted-foreground">
					{chart ? 'The link opens at this chart and shows this picture.' : 'The link shows this picture.'}
				</p>
				<button type="button" class="-m-2 p-2 text-muted-foreground hover:text-foreground" aria-label="Close" on:click={() => close()}
					><X class="h-4 w-4" aria-hidden="true" /></button
				>
			</div>
			<img
				src={picture}
				alt="Preview of the link"
				width="1200"
				height="630"
				class="aspect-[1200/630] w-full rounded-lg bg-zinc-900 {loaded ? '' : 'animate-pulse'}"
				on:load={() => (loaded = true)}
				on:error={() => (loaded = true)}
			/>
			<div class="mt-3 flex gap-2">
				{#if canShare}
					<button type="button" class="link-button link-button-main flex-1 justify-center" on:click={shareSheet}
						><Share2 class="h-4 w-4" aria-hidden="true" />Share</button
					>
				{/if}
				<button
					type="button"
					class="link-button flex-1 justify-center {canShare ? 'rounded-lg bg-muted px-4' : 'link-button-main'}"
					on:click={copyLink}
				>
					{#if done === 'link'}<Check class="h-4 w-4" aria-hidden="true" />Copied{:else}<Link
							class="h-4 w-4"
							aria-hidden="true"
						/>Copy link{/if}
				</button>
			</div>
			<div class="mt-2 flex gap-2">
				{#if canCopyPictures}
					<button type="button" class="link-button flex-1 justify-center rounded-lg bg-muted px-4" on:click={copyPicture}>
						{#if done === 'picture'}<Check class="h-4 w-4" aria-hidden="true" />Copied{:else}<Copy
								class="h-4 w-4"
								aria-hidden="true"
							/>Copy picture{/if}
					</button>
				{/if}
				<a
					class="link-button flex-1 justify-center rounded-lg bg-muted px-4"
					href={picture}
					download="observatory-{path.split('/').filter(Boolean).pop() ?? 'home'}{chart ? `-${chart}` : ''}.png"
					><Download class="h-4 w-4" aria-hidden="true" />Download</a
				>
			</div>
			{#if chart}
				<button type="button" class="link-button mt-2 w-full justify-center rounded-lg bg-muted" on:click={embed}
					><Code class="h-4 w-4" aria-hidden="true" />Embed on your site or in your notes</button
				>
			{/if}
			<p class="sr-only" aria-live="polite">{done ? 'Copied' : ''}</p>
			{#if problem}
				<p class="mt-2 text-sm" role="alert">{problem}</p>
				<p class="mt-1 break-all text-sm text-muted-foreground">{address}</p>
			{/if}
			<ul class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
				{#each networks as { name, href } (name)}
					<li><a class="text-link inline-block py-1" {href} target="_blank" rel="noopener noreferrer">{name}</a></li>
				{/each}
			</ul>
		</div>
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
