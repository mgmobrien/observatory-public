<script lang="ts">
	import { onMount } from 'svelte';
	import { INBOX_PATH, type Inbox } from '$lib/inbox/api';

	// What visitors wrote is shown as plain text only, and their words never become a link or HTML.

	const KEY = '#key=';
	const SETUP = '#setup=';
	const REMEMBERED = 'inbox-key';

	type Kind = 'question' | 'search' | 'message';
	interface Entry {
		kind: Kind;
		words: string;
		date: string;
		/** We had nothing for it */
		empty: boolean;
		answer?: Inbox['searches'][number]['answer'];
		from?: 'person' | 'agent';
	}

	const FILTERS: Array<{ id: string; label: string; fits: (entry: Entry) => boolean }> = [
		{ id: 'all', label: 'All', fits: () => true },
		{ id: 'questions', label: 'Questions', fits: ({ kind }) => kind === 'question' },
		{ id: 'searches', label: 'Searches', fits: ({ kind }) => kind === 'search' },
		{ id: 'empty', label: 'Found nothing', fits: ({ empty }) => empty },
		{ id: 'pressed', label: 'Link pressed', fits: ({ answer }) => !!answer?.pressed.length },
		{ id: 'messages', label: 'Messages', fits: ({ kind }) => kind === 'message' }
	];
	const KINDS: Record<Kind, string> = { question: 'Question', search: 'Search', message: 'Message' };
	const NEXT = { asked: 'Then asked again', feedback: 'Then opened the feedback form', closed: 'Then closed it' };

	let state: 'loading' | 'locked' | 'failed' | 'ready' = 'loading';
	let entries: Entry[] = [];
	let filter = 'all';
	let copied = false;

	$: fits = FILTERS.find(({ id }) => id === filter)!.fits;
	$: shown = entries.filter(fits);
	$: days = [...new Set(shown.map(({ date }) => date))].map((date) => ({
		date,
		entries: shown.filter((entry) => entry.date === date)
	}));

	const dayName = (date: string) =>
		new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
			weekday: 'long',
			month: 'long',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});

	const hex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');

	/** Makes a key in this browser and tells our server only its hash */
	async function makeKey(setup: string) {
		const key = hex(crypto.getRandomValues(new Uint8Array(32)));
		const keyHash = hex(
			new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))
		);
		const response = await fetch(INBOX_PATH, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ setup, keyHash })
		});
		if (response.ok) return key;
		if (response.status === 401) return '';
		throw new Error(`${response.status}`);
	}

	/** A browser can refuse to remember anything. The address still holds the key then. */
	function remembered() {
		try {
			return localStorage.getItem(REMEMBERED) ?? '';
		} catch {
			return '';
		}
	}

	async function open() {
		const { hash, pathname } = location;
		state = 'loading';
		try {
			// The link keeps working in a browser that already used it, also after it has run out
			let key = hash.startsWith(KEY) ? hash.slice(KEY.length) : remembered();
			if (!key && hash.startsWith(SETUP)) key = await makeKey(hash.slice(SETUP.length));
			if (!key) return (state = 'locked');

			const response = await fetch(INBOX_PATH, {
				headers: { authorization: `Bearer ${key}` },
				cache: 'no-store'
			});
			if (response.status === 401) {
				if (remembered() !== key) return (state = 'locked');
				// That key was locked out, but a new link may still let this browser in
				localStorage.removeItem(REMEMBERED);
				return open();
			}
			if (!response.ok) throw new Error(`${response.status}`);
			const inbox: Inbox = await response.json();

			// In the address, so that a bookmark or another browser opens it too
			history.replaceState(history.state, '', `${pathname}${KEY}${key}`);
			try {
				localStorage.setItem(REMEMBERED, key);
			} catch {
				// The address has it
			}
			entries = [
				...inbox.messages.map(
					({ message, date, from }): Entry => ({ kind: 'message', words: message, date, from, empty: false })
				),
				...inbox.searches.map(
					({ query, date, found, answer }): Entry => ({
						kind: answer ? 'question' : 'search',
						words: query,
						date,
						answer,
						empty: answer ? !answer.text : !found
					})
				)
			].sort((a, b) => b.date.localeCompare(a.date));
			state = 'ready';
		} catch {
			state = 'failed';
		}
	}

	async function copyLink() {
		await navigator.clipboard.writeText(location.href).catch(() => prompt('Your private link', location.href));
		copied = true;
	}

	onMount(open);
</script>

<svelte:window on:hashchange={() => location.hash !== '#main' && open()} />

<!-- Without PageMeta, because nobody shares this page and it has no link picture -->
<svelte:head>
	<title>Inbox | Observatory</title>
	<meta name="description" content="A private page for the people who run Observatory." />
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="container max-w-3xl pb-16 pt-10 sm:pt-14">
	<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">What people typed</h1>

	{#if state === 'loading'}
		<p class="mt-4 text-muted-foreground" role="status">Opening…</p>
	{:else if state === 'locked'}
		<p class="mt-4 text-lg text-muted-foreground">
			This page is only for the people who run Observatory. If that's you, open it with your private link.
			A link that lets you in for the first time only works for a few days.
		</p>
	{:else if state === 'failed'}
		<p class="mt-4 text-lg text-muted-foreground">That didn't load, so please try again.</p>
		<button type="button" class="link-button link-button-main mt-4" on:click={open}>Try again</button>
	{:else}
		<p class="mt-3 text-muted-foreground">
			Every search, question and message, word for word. Our own tests are in here too. Bookmark this page to
			come back, and keep its link to yourself, because anyone who has it can read this.
		</p>
		<button type="button" class="link-button" on:click={copyLink}>
			{copied ? 'Copied your private link' : 'Copy your private link'}
		</button>

		<div class="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Show">
			{#each FILTERS as { id, label, fits } (id)}
				<button
					type="button"
					class="min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium {filter === id
						? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
						: 'bg-background hover:bg-emerald-50 dark:hover:bg-emerald-950/60'}"
					aria-pressed={filter === id}
					on:click={() => (filter = id)}
				>
					{label} <span class="tabular-nums opacity-75">{entries.filter(fits).length}</span>
				</button>
			{/each}
		</div>

		{#each days as day (day.date)}
			<section class="mt-10" aria-label={dayName(day.date)}>
				<h2 class="text-xl font-semibold tracking-tight">{dayName(day.date)}</h2>
				<ul class="mt-3">
					{#each day.entries as { kind, words, answer, empty, from }}
						<li class="border-t py-4" data-entry={kind}>
							<p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
								<span>{KINDS[kind]}{from === 'agent' ? ' from an agent' : from ? ' from a person' : ''}</span>
								{#if empty}
									<span
										class="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200"
										>{answer ? 'No answer' : 'Found nothing'}</span
									>
								{/if}
							</p>
							<p class="words mt-1 text-lg font-medium leading-snug">{words}</p>
							{#if answer}
								{#if answer.text}
									<p class="words mt-3 border-l-2 border-emerald-600/50 pl-4 leading-relaxed">{answer.text}</p>
								{/if}
								{#if answer.links.length}
									<ul class="mt-3 space-y-1 pl-4 text-sm">
										{#each answer.links as link}
											<li class="words {answer.pressed.includes(link) ? 'font-medium' : 'text-muted-foreground'}">
												{link}{#if answer.pressed.includes(link)}<span
														class="ml-2 whitespace-nowrap text-emerald-700 dark:text-emerald-400">✓ Pressed</span
													>{/if}
											</li>
										{/each}
									</ul>
								{/if}
								<p class="mt-3 pl-4 text-sm text-muted-foreground">
									{answer.links.length && !answer.pressed.length ? 'No link pressed. ' : ''}{answer.next
										? `${NEXT[answer.next]}.`
										: ''}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{:else}
			<p class="mt-10 text-muted-foreground">Nothing here yet.</p>
		{/each}
	{/if}
</div>

<style>
	.words {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
