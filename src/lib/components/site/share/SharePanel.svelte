<script lang="ts">
	// What opens from ShareButton.svelte, which loads it when someone reaches for the button.
	// Nothing is loaded from the networks: they are plain links, and the picture is our own.
	import Check from 'lucide-svelte/icons/check';
	import Code from 'lucide-svelte/icons/code';
	import Copy from 'lucide-svelte/icons/copy';
	import Download from 'lucide-svelte/icons/download';
	import Link from 'lucide-svelte/icons/link';
	import Share2 from 'lucide-svelte/icons/share-2';
	import X from 'lucide-svelte/icons/x';
	import { createEventDispatcher, onMount } from 'svelte';
	import { version } from '$app/environment';
	import { SITE, chartPath, picturePath, type ShareChoice } from '$lib/share';

	export let path: string;
	export let chart: string | undefined;
	export let choice: ShareChoice;
	export let title: string;
	export let panel: HTMLElement | undefined = undefined;

	const dispatch = createEventDispatcher<{ close: void; embed: void }>();

	let done: 'link' | 'picture' | null = null;
	let problem = '';
	const canShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
	const canCopyPictures = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
	let loaded = false;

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

	onMount(() => {
		if (!panel) return;
		panel.focus({ preventScroll: true });
		// The lower half of a chart near the end of the screen
		const { bottom } = panel.getBoundingClientRect();
		if (bottom > innerHeight) scrollBy({ top: bottom - innerHeight + 16, behavior: 'smooth' });
	});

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
	async function shareSheet() {
		try {
			await navigator.share({ title, url: address });
			dispatch('close');
		} catch {
			// Closed without sharing
		}
	}
	/** Shown by the button, which loads the builder */
	export const fail = (message: string) => (problem = message);
</script>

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
		<button type="button" class="-m-2 p-2 text-muted-foreground hover:text-foreground" aria-label="Close" on:click={() => dispatch('close')}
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
		<button type="button" class="link-button mt-2 w-full justify-center rounded-lg bg-muted" on:click={() => dispatch('embed')}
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
