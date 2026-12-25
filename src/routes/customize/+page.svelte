<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { afterNavigate, goto, replaceState } from '$app/navigation';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { askForChange, askForPage } from '$lib/custom-pages/ask';
	import CustomFrame from '$lib/custom-pages/CustomFrame.svelte';
	import CustomPage from '$lib/custom-pages/CustomPage.svelte';
	import Gallery from '$lib/custom-pages/Gallery.svelte';
	import example from '$lib/custom-pages/example.html?raw';
	import { titleOf } from '$lib/custom-pages/frame';
	import { isPageLink, MAX_HTML, readPage, writePage } from '$lib/custom-pages/link';
	import { isRivalsLink, rivalsPage } from '$lib/custom-pages/rivals';
	import { KEY_PREFIX, PAGES_API } from '$lib/custom-pages/saved';

	export let data;

	const IDEAS = [
		{
			name: 'My plugin and its rivals',
			text: 'I make the plugin [name]. Every morning I want to see how it did this week against [names of other plugins], what they released, and new plugins in my category.'
		},
		{
			name: 'Everything new in one area',
			text: 'I follow [a category, such as AI assistance]. Show me the plugins that are new or growing fast there this week, and what changed in the biggest ones.'
		},
		{
			name: 'The plugins my team uses',
			text: 'My team uses [names of plugins]. Show me which of them have a new version, what changed in it, and whether any has gone quiet.'
		}
	];

	const STEPS = [
		{
			title: 'You say what you want',
			text: 'Describe it in your own words below. Then copy the message and paste it to your AI assistant.'
		},
		{
			title: 'Your assistant builds it',
			text: 'It reads our instructions and writes the page, using our data. Then it opens the page for you, or gives you a file to open here.'
		},
		{
			title: 'You get your own page',
			text: 'It has its own link, which you can bookmark and open any day to see the newest numbers. To change something, ask your assistant.'
		}
	];

	/** The page in the address, or null for the page that explains all this */
	let html: string | null = null;
	let opened = '';
	let damaged = false;
	let said = '';

	let wish = IDEAS[0].text;
	let pasted = '';
	let pasteProblem = '';
	let exampleShown = false;
	let deleted = false;

	$: name = html === null ? '' : titleOf(html);

	let view: CustomPage;
	let saving = false;

	/** Gives the page a short link. The answer holds the key, which only the maker gets. */
	async function save() {
		saving = true;
		try {
			const response = await fetch(PAGES_API, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ html })
			});
			const answer = await response.json();
			if (!response.ok) throw new Error(answer.message);
			await goto(`/p/${answer.id}${KEY_PREFIX}${answer.key}`);
		} catch (error) {
			view.say(error instanceof Error ? error.message : 'It could not be saved');
		} finally {
			saving = false;
		}
	}

	async function readAddress() {
		const { hash } = location;
		if (hash === '#deleted') {
			deleted = true;
			history.replaceState(history.state, '', location.pathname);
		} else if (hash) deleted = false;
		if (!isPageLink(hash) && !isRivalsLink(hash)) {
			// "Skip to content" replaced the page in the address
			if (html !== null && hash) replaceState(opened, {});
			else [html, opened, damaged, exampleShown, said] = [null, '', false, true, ''];
			return;
		}
		if (hash === opened) return;
		said = '';
		try {
			const read = isRivalsLink(hash) ? rivalsPage(hash) : await readPage(hash);
			[html, opened, damaged] = [read, hash, false];
		} catch {
			[html, opened, damaged] = [null, '', true];
		}
	}

	async function open(page: string) {
		pasteProblem = '';
		// Agents often wrap a file in a code block
		const text = page.trim().replace(/^```\w*\n([\s\S]*)\n```$/, '$1');
		const link = /#page=[\w%-]+/.exec(text);
		if (link && !text.includes('<')) await goto(link[0]);
		else if (!text.includes('<')) pasteProblem = "That doesn't look like a page, so please paste the whole HTML file.";
		else if (text.length > MAX_HTML) pasteProblem = `That is too long, because a page can have up to ${MAX_HTML.toLocaleString('en-US')} characters.`;
		else {
			await goto(await writePage(text));
			scrollTo({ top: 0 });
		}
	}

	async function openFile(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (file) await open(await file.text());
	}

	async function copy(text: string, done: string) {
		try {
			await navigator.clipboard.writeText(text);
			said = done;
		} catch {
			said = "Your browser didn't let us copy";
		}
	}

	onMount(() => {
		exampleShown = !isPageLink(location.hash) && !isRivalsLink(location.hash);
		readAddress().then(() => document.documentElement.classList.remove('custom-page-soon'));
	});
	// Links within this page change the address without a hashchange event
	afterNavigate(({ from }) => {
		if (from) readAddress();
	});
	onDestroy(() => {
		if (browser) document.documentElement.classList.remove('custom-page-soon');
	});

	// Runs before the page is drawn, so that someone opening their own page never sees this one first
	const hideIntro = `<script>if (/^#(page|rivals)=/.test(location.hash)) document.documentElement.classList.add('custom-page-soon')</${'script'}>`;
</script>

<svelte:window on:hashchange={readAddress} />

<PageMeta
	title={name ? `${name} | Observatory` : 'Make your own Observatory | Observatory'}
	description="Tell your AI agent what you want to see about Obsidian plugins, and it builds you a page of your own from our data, with a link you can open every day."
	path="/customize"
/>
<svelte:head>
	{@html hideIntro}
</svelte:head>

{#if damaged}
	<div class="container max-w-3xl py-16">
		<h1 class="text-3xl font-semibold tracking-tight">This link is damaged</h1>
		<p class="mt-3 text-muted-foreground">
			The whole page is kept in the link, and part of it is missing or changed. That can happen when an
			app cuts a long link short, so try to get the full link again. A link with
			<code>#rivals=</code> needs two to eight plugin ids.
		</p>
		<a href="/customize" class="link-button mt-6" on:click={() => (damaged = false)}>Make a new page</a>
	</div>
{:else if html !== null}
	{#key opened}
		<CustomPage {html} {name} bind:this={view}>
			{#if data.canSave}
				<button type="button" class="font-semibold text-link" disabled={saving} on:click={save}>
					{saving ? 'Saving…' : 'Save it'}
				</button>
			{/if}
			<button type="button" class="text-link" on:click={() => view.copy(location.href, 'Copied')}>
				Copy link
			</button>
			<button
				type="button"
				class="text-link"
				on:click={() => view.copy(askForChange(html ?? ''), 'Copied, now paste it to your assistant')}
			>
				Change it
			</button>
			<a href="/customize" class="text-link">Make another</a>
		</CustomPage>
	{/key}
{:else}
	<div class="intro container pb-12 pt-10">
		{#if deleted}
			<p class="mb-6 rounded-xl border bg-card px-4 py-3" role="status">Your page is deleted.</p>
		{/if}
		<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
			Make your own Observatory
		</h1>
		<p class="mt-3 max-w-3xl text-lg text-muted-foreground">
			Get a page that shows only the plugins and numbers you care about. The AI assistant you already
			use builds it for you, so you don't need to write any code.
		</p>

		<ol class="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-3" aria-label="How it works">
			{#each STEPS as { title, text }, i}
				<li class="flex gap-3">
					<span
						class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-700 font-semibold text-white"
						aria-hidden="true">{i + 1}</span
					>
					<div>
						<h2 class="text-lg font-semibold leading-8">{title}</h2>
						<p class="text-muted-foreground">{text}</p>
					</div>
				</li>
			{/each}
		</ol>

		<div class="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[2fr_3fr]">
			<section class="flex flex-col self-start" aria-labelledby="ask">
				<h2 id="ask" class="text-xl font-semibold">What do you want to see?</h2>
				<div class="mt-2 flex flex-wrap gap-x-5 text-sm">
					{#each IDEAS as idea}
						<button
							type="button"
							class="border-b-2 py-1.5 transition-colors {wish === idea.text
								? 'border-emerald-600 font-medium dark:border-emerald-500'
								: 'border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground'}"
							aria-pressed={wish === idea.text}
							on:click={() => (wish = idea.text)}>{idea.name}</button
						>
					{/each}
				</div>
				<textarea
					bind:value={wish}
					rows="6"
					aria-label="What you want to see"
					class="mt-3 w-full rounded-lg border bg-background p-3"
				></textarea>
				<div class="mt-3 flex flex-wrap items-center gap-4">
					<button
						type="button"
						class="link-button link-button-main"
						on:click={() => copy(
								askForPage(wish),
								/\[.+\]/.test(wish)
									? 'Copied, so you can fill in the words in [brackets] and send it'
									: 'Copied, now paste it to your assistant'
							)}
					>
						Copy the message
					</button>
					<span role="status" class="text-sm text-muted-foreground">{said}</span>
				</div>
				<p class="mt-4 text-sm text-muted-foreground">
					This works best with an assistant that can run commands on your computer, because it can open
					the page for you. It reads
					<a href="/customize.md" class="text-link" data-sveltekit-reload>our instructions for agents</a>.
				</p>
			</section>

			<section aria-labelledby="example" class="min-w-0">
				<div class="mb-3 flex flex-wrap items-center justify-between gap-3">
					<h2 id="example" class="text-xl font-semibold">
						An example for the maker of <a href="/plugins/tasknotes" class="text-link">TaskNotes</a>
					</h2>
					<button type="button" class="link-button" on:click={() => open(example)}>Open it full size</button>
				</div>
				<div class="overflow-hidden rounded-xl border">
					{#if exampleShown}
						<CustomFrame html={example} title="Example of a custom page" class="h-[560px]" />
					{:else}
						<div class="h-[560px]"></div>
					{/if}
				</div>
			</section>
		</div>

		<section class="mt-12 max-w-3xl" aria-labelledby="paste">
			<h2 id="paste" class="text-2xl font-semibold tracking-tight">Did your assistant give you a file?</h2>
			<p class="mt-1 text-muted-foreground">
				Some assistants can't open the page for you. Choose the file it made, or paste the code it wrote.
			</p>
			<textarea
				bind:value={pasted}
				rows="5"
				aria-label="The HTML of your page"
				spellcheck="false"
				class="mt-3 w-full rounded-lg border bg-background p-3 font-mono text-sm"
			></textarea>
			<div class="mt-2 flex flex-wrap items-center gap-4">
				<button type="button" class="link-button" on:click={() => open(pasted)}>Open my page</button>
				<input type="file" accept=".html,.htm,text/html" aria-label="Choose the file" class="text-sm" on:change={openFile} />
			</div>
			<p role="alert" class="mt-2 text-sm">{pasteProblem}</p>
		</section>

		{#if data.canSave && exampleShown}
			<Gallery />
		{/if}

		<section class="mt-10 max-w-3xl space-y-3" aria-labelledby="kept">
			<h2 id="kept" class="text-2xl font-semibold tracking-tight">Where your page is kept</h2>
			{#if data.canSave}
				<p>
					Your assistant can save the page with us, or you can press "Save it". You get two links: a
					short one to bookmark and share, and a private one that lets you change or delete the page. Keep the
					private one, because we can't give it to you again. The privacy page says
					<a href="/privacy#saved-pages" class="text-link">what we save</a>.
				</p>
				<p>
					If you don't save it, the whole page is inside a long link, and we have no copy.
				</p>
			{:else}
				<p>
					Your whole page is inside its link, so bookmark it. We don't have a copy, and we can't bring
					it back if you lose the link. As on any site, we do see which data files a page asks for.
				</p>
				<p>
					Anyone you send the link to can open the page. It is long, so some chat apps cut it short.
				</p>
			{/if}
			<p>
				When you open a page that somebody else made, don't type passwords or anything private into it.
				We keep these pages apart from the rest of the site, but we don't check them. A harmful one could
				pass on what you type and your IP address{data.canSave ? ', and the small ones in the gallery run too' : ''}.
			</p>
		</section>
	</div>
{/if}

<style>
	:global(.custom-page-soon) .intro {
		visibility: hidden;
	}
</style>
