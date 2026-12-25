<script lang="ts">
	import { afterNavigate, goto, invalidateAll } from '$app/navigation';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { askForChange, askForOwn } from '$lib/custom-pages/ask';
	import CustomPage from '$lib/custom-pages/CustomPage.svelte';
	import { KEY_PREFIX, PAGES_API } from '$lib/custom-pages/saved';

	export let data;

	let view: CustomPage;
	let ready = false;
	/** From the maker's private link. Unset when our server says that it doesn't fit. */
	let key = '';
	/** The page that `key` and the rest belong to */
	let shown = '';
	let anyway = false;
	let sureToDelete = false;
	let sureToReport = false;
	let noticeClosed = false;

	$: ({ id, html, title, inGallery, reported, isNew } = data.saved);
	$: where = key
		? `The page is saved with us, and its id is ${id}. Save the new version there with PUT, as the instructions say. The key is ${key}`
		: '';

	const privateLink = () => `${link()}${KEY_PREFIX}${key}`;
	const link = () => `${location.origin}/p/${id}`;

	async function send(method: string, path = '', body?: object) {
		const response = await fetch(`${PAGES_API}/${id}${path}`, {
			method,
			headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) },
			body: JSON.stringify(body ?? {})
		}).catch(() => null);
		if (response?.ok) return true;
		view.say((await response?.json().catch(() => null))?.message ?? "That didn't work, so please try again");
		return false;
	}

	async function toggleGallery() {
		const now = !inGallery;
		if (!(await send('PUT', '', { gallery: now }))) return;
		await invalidateAll();
		view.say(now ? 'It is in the gallery now' : 'Taken out of the gallery');
	}

	async function remove() {
		if (!sureToDelete) sureToDelete = true;
		else if (await send('DELETE')) await goto('/customize#deleted');
	}

	async function report() {
		if (!sureToReport) sureToReport = true;
		else if (await send('POST', '/report')) await invalidateAll();
	}

	/**
	 * A framed page can read our address, with what comes after the "#". So the key leaves the
	 * address before the frame is there, and never goes back into it. The browser keeps it with this
	 * step of the history, which the frame can't read, so that it survives a reload and "Back".
	 */
	async function start() {
		const { hash, pathname } = location;
		const inAddress = hash.startsWith(KEY_PREFIX) ? hash.slice(KEY_PREFIX.length) : '';
		// "Skip to content" also changes the address
		if (shown === id && !inAddress) {
			// That is a new step of the history, so it needs the key too. Going back quickly, the address
			// can already be another page's.
			if (key && pathname === `/p/${id}`) history.replaceState({ ...history.state, makerKey: key }, '');
			return;
		}
		const opening = (shown = id);
		const given: string = inAddress || (history.state?.makerKey ?? '');
		ready = false;
		[key, anyway, sureToDelete, sureToReport, noticeClosed] = ['', false, false, false, false];
		if (given) {
			history.replaceState({ ...history.state, makerKey: given }, '', pathname);
			const response = await fetch(`${PAGES_API}/${opening}`, {
				headers: { authorization: `Bearer ${given}` }
			}).catch(() => null);
			const answer = response?.ok ? await response.json().catch(() => null) : null;
			// Someone went on to another page in the meantime
			if (shown !== opening) return;
			// Without an answer the key stays, because its maker may have no other copy. Every change checks it.
			if (!answer || answer.mine) key = given;
			else history.replaceState({ ...history.state, makerKey: undefined }, '');
		}
		ready = true;
	}

	// Also runs when one saved page links to another
	afterNavigate(start);
</script>

<svelte:window on:hashchange={start} />

<PageMeta
	title="{title} | Observatory"
	description="A page about Obsidian plugins that a visitor made with their AI agent, from Observatory's data."
	path="/p/{id}"
/>
<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if !ready || shown !== id}
	<!-- Nothing of the page before we know whose it is -->
{:else if reported && !anyway}
	<div class="container max-w-3xl py-16">
		<h1 class="text-3xl font-semibold tracking-tight">Someone reported this page</h1>
		<p class="mt-3 text-muted-foreground">
			A visitor made it, and we haven't checked it. It may show false numbers or pretend to be someone.
			Don't type anything private into it.
		</p>
		<div class="mt-6 flex flex-wrap gap-x-6 gap-y-2">
			<a href="/customize" class="link-button link-button-main">Make a page of your own</a>
			<button type="button" class="link-button" on:click={() => (anyway = true)}>Open it anyway</button>
		</div>
	</div>
{:else}
	{#key html}
		<CustomPage {html} name={title} {where} bind:this={view}>
			<button type="button" class="text-link" on:click={() => view.copy(link(), 'Copied the link to share')}>
				Copy link to share
			</button>
			{#if key}
				<button
					type="button"
					class="text-link"
					on:click={() => view.copy(askForChange(html, where), 'Copied, now paste it to your assistant')}
				>
					Change it
				</button>
				{#if !isNew || noticeClosed || reported}
					<button
						type="button"
						class="text-link"
						on:click={() => view.copy(privateLink(), 'Copied your private link')}
					>
						Copy private link
					</button>
				{/if}
				<button type="button" class="text-link" on:click={toggleGallery}>
					{inGallery ? 'Take out of the gallery' : 'Show in the gallery'}
				</button>
				<button type="button" class="text-link" on:click={remove}>
					{sureToDelete ? 'Really delete it?' : 'Delete'}
				</button>
			{:else}
				<button
					type="button"
					class="text-link"
					on:click={() => view.copy(askForOwn(html), 'Copied, now paste it to your assistant')}
				>
					Make one like it
				</button>
				{#if !reported}
					<button type="button" class="text-link" on:click={report}>
						{sureToReport ? 'Really report it?' : 'Report'}
					</button>
				{/if}
			{/if}
			<svelte:fragment slot="notice">
				{#if key && reported}
					<p class="border-b bg-card px-4 py-2 text-sm">
						Someone reported this page, so others are asked before it opens.
						<a href="/requests" class="text-link">Tell us</a> if that is a mistake.
					</p>
				{:else if key && isNew && !noticeClosed}
					<div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b bg-card px-4 py-4">
						<div class="min-w-0 flex-1 basis-80">
							<h2 class="text-lg font-semibold">Your page is live</h2>
							<p class="text-sm text-muted-foreground">
								Bookmark it to open it any day. Keep the private link somewhere safe too, because only that
								link can change or delete the page, and we can't show it to you again.
							</p>
						</div>
						<div class="flex flex-wrap gap-x-6 gap-y-2">
							<button
								type="button"
								class="link-button link-button-main"
								on:click={() => view.copy(privateLink(), 'Copied your private link')}
							>
								Copy private link
							</button>
							<button type="button" class="link-button" on:click={() => (noticeClosed = true)}>Done</button>
						</div>
					</div>
				{/if}
			</svelte:fragment>
		</CustomPage>
	{/key}
{/if}
