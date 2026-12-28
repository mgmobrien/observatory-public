<script lang="ts">
	// The one box for finding something and for asking. Typing searches. The results always
	// offer to ask the Observatory agent: first when nothing surely fits or the words are a question, else last.
	// The highlighted one says what Enter does.
	// Finished searches are saved without who made them. Without scripts it submits to the plugin list.
	import { onDestroy, tick, type ComponentType } from 'svelte';
	import { OUR_PLUGINS } from '$lib/our-plugins';
	import CornerDownLeft from 'lucide-svelte/icons/corner-down-left';
	import Search from 'lucide-svelte/icons/search';
	import Dome from '$lib/components/site/Dome.svelte';
	import { formatDay } from '$lib/departed-plugins';
	import { BY_US, isOurs, type AnswerLink } from '$lib/answers/api';
	import { createAsker, needsAnswer } from '$lib/answers/ask';
	import { MAX_MESSAGE_LENGTH } from '$lib/requests/api';
	import { isPoorAnswer, MATCH_NOTES, type SearchResponse } from '$lib/search/api';
	import { createSearchRecorder } from '$lib/search/record';
	import { listAddress } from '$lib/search/list-address';
	import { isChartPath } from '$lib/share';
	import { subcategoryLink } from '$lib/subcategories';
	import { createSearchStore } from '$lib/search/store';
	import { normalize } from '$lib/search/words';

	/** Tells two boxes on one page apart */
	export let id: string;
	let value = '';
	/** Shows the results over the page while the box has focus, instead of under the box */
	export let floating = false;
	/** How many plugins to show before "See all" */
	export let limit = 6;
	export let input: HTMLInputElement | undefined = undefined;

	/** Said beside plugins from the company behind this site */
	const OUR_NOTE = 'Made by System 3, which also makes this site.';

	interface Item {
		/** Empty for the one that asks the Observatory agent */
		href: string;
		title: string;
		by?: string;
		detail: string;
		note?: string;
		/** Shows all of `detail` instead of one line */
		isWrapped?: boolean;
		/** Said above the first item of a kind */
		heading?: string;
	}

	const ASK_AGENT: Item = { href: '', title: 'Ask the Observatory agent', detail: '' };

	const search = createSearchStore();
	const asker = createAsker();
	const recorder = createSearchRecorder(asker);
	onDestroy(() => {
		recorder.finish();
		asker.clear();
	});

	/** Shows the agent's answer. It loads once someone uses the box, because most visitors never do. */
	let AgentAnswer: ComponentType | null = null;
	const loadAnswer = async () => {
		AgentAnswer ??= (await import('$lib/answers/AgentAnswer.svelte')).default;
	};

	let focused = false;
	/** Enter was pressed before the results came, so it acts when they do */
	let entered = false;
	/** The item that Enter opens, or -1 */
	let active = -1;
	/** The item that the arrow keys chose */
	let chosen: string | undefined;
	let isWritten = false;
	let container: HTMLElement;
	let resultsBox: HTMLElement;

	$: find(value);
	$: ({ query, results, isLoading, failed } = $search);
	$: isAsked = $asker.status !== 'idle';
	/** Whether the Observatory agent is still busy, so that nothing below it moves while someone points at it */
	$: isBusy =
		$asker.status === 'thinking' ||
		$asker.status === 'writing' ||
		($asker.status === 'answered' && !isWritten);
	$: items =
		!results || isBusy ? [] : listItems(results, $asker.answer?.links ?? [], isAsked, query, limit);
	$: chosenAt = items.findIndex(({ href }) => href === chosen);
	// After an answer, only the arrow keys choose, so that pressing Enter twice opens nothing
	$: active = chosenAt >= 0 ? chosenAt : items.length && !isAsked ? 0 : -1;
	$: open = value.trim().length > 1 && (!!results || failed) && (!floating || focused);
	$: if (entered && !isLoading) actWhenShown();

	async function actWhenShown() {
		await tick();
		if (entered) act();
	}

	// Not a reactive statement: those above would miss a change to the answer that it makes
	onDestroy(search.subscribe(follow));

	function follow({ query, results, isLoading }: typeof $search) {
		if (!results || isLoading) asker.clear();
		else recorder.saw(query);
	}

	function ask() {
		// The button that was pressed goes away. Losing the focus with it would close the results.
		if (resultsBox.contains(document.activeElement)) resultsBox.focus();
		chosen = undefined;
		loadAnswer().catch(() => (failed = true));
		recorder.ask(query);
	}

	function focus() {
		focused = true;
		loadAnswer().catch(() => {});
	}

	function find(value: string) {
		entered = false;
		chosen = undefined;
		if (value.trim().length > 1) search.search(value);
		else {
			search.clear();
			recorder.cleared();
		}
	}

	function listItems(
		results: SearchResponse,
		picks: AnswerLink[],
		isAsked: boolean,
		query: string,
		limit: number
	): Item[] {
		const picked = picks.map(({ href, name, why }) => ({
			href,
			title: name,
			detail: why,
			by: isOurs({ href }) ? BY_US : undefined,
			isWrapped: true
		}));
		const plugins = results.plugins.slice(0, limit);
		const groups = [
			...results.categories.map((category) => ({
				...category,
				href: `/categories/${category.id}`
			})),
			...results.subcategories.map((one) => ({ ...one, href: subcategoryLink(one) }))
		];
		// A plugin with exactly this name is what Enter should open, not a category that contains it
		const isNamed = !!plugins[0] && normalize(plugins[0].name) === normalize(query);
		const groupItems: Item[] = groups.map(({ href, name, pluginCount }, i) => ({
			href,
			title: name,
			detail: `${pluginCount.toLocaleString('en-US')} plugins`,
			heading: i ? undefined : 'Categories'
		}));
		const lists: Item[][] = [
			isNamed ? [] : groupItems,
			plugins.map(({ id, name, author, description }, i) => ({
				href: `/plugins/${id}`,
				title: name,
				by: `by ${author}`,
				detail: description,
				note: OUR_PLUGINS.includes(id) ? OUR_NOTE : undefined,
				heading: i || !groups.length ? undefined : 'Plugins'
			})),
			results.total > plugins.length
				? [
						{
							href: listAddress({ search: query }),
							title: `See all ${results.total.toLocaleString('en-US')} plugins`,
							detail: ''
						}
					]
				: [],
			isNamed ? groupItems : [],
			results.departed.map(({ id, name, lastListed }, i) => ({
				href: `/plugins/${id}`,
				title: name,
				detail: `Last listed ${formatDay(lastListed)}`,
				heading: i ? undefined : "Not in Obsidian's list"
			})),
			results.blocked.map(({ id, name, notice }, i) => ({
				href: `/plugins/${id}`,
				title: name,
				detail: notice,
				heading: i ? undefined : 'Not in our lists'
			}))
		];
		const found = lists.flat().filter(({ href }) => !picks.some((pick) => pick.href === href));
		const isPoor = isPoorAnswer(results) || needsAnswer(query, results);
		let heading = found[0]?.heading;
		if (picked.length) heading = 'Also found';
		else if (!isAsked)
			heading = MATCH_NOTES[results.kind] ?? heading ?? (isPoor ? 'Results' : undefined);
		// What only shares parts of words is no help below an answer
		if (picked.length && results.kind === 'weak') return picked;
		if (found.length) found[0] = { ...found[0], heading };
		if (isAsked) return [...picked, ...found];
		return isPoor ? [ASK_AGENT, ...found] : [...found, ASK_AGENT];
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && floating) focused = false;
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (!step || !open || !items.length) return;
		event.preventDefault();
		// From no choice, up leads to the last result
		const from = active < 0 && step < 0 ? 0 : active;
		const next = (from + step + items.length) % items.length;
		chosen = items[next].href;
		document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		focused = true;
		// While a new search loads, the list still shows the last one
		if (isLoading) entered = true;
		else act();
	}

	function act() {
		entered = false;
		const item = items[active];
		if (!item && $asker.status === 'failed') return ask();
		if (!item) return;
		if (item === ASK_AGENT) return ask();
		recorder.opened(item.href);
		recorder.finish();
		window.location.href = item.href;
	}

	/**
	 * Safari doesn't focus a link or button that is clicked, which would close the results under the
	 * pointer. Anywhere else a press must work as usual, so that text can be selected.
	 */
	function keepFocus(event: MouseEvent) {
		if (floating && (event.target as Element).closest('a, button')) event.preventDefault();
	}

	function leave(event: FocusEvent) {
		if (container.contains(event.relatedTarget as Node | null)) return;
		focused = false;
		// Someone may come back to an answer, for example from a link in a new tab
		if (!isAsked) recorder.finish();
	}
</script>

<svelte:window on:pagehide={recorder.finish} />

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div class="relative" bind:this={container} on:focusin={focus} on:focusout={leave}>
	<form action="/plugins" on:submit={submit}>
		<label class="sr-only" for={id}>Search or ask our agent</label>
		<div
			class="flex items-center gap-2 rounded-xl border border-zinc-300 bg-card p-1.5 pl-4 focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/20 dark:border-zinc-700 dark:focus-within:border-emerald-500"
		>
			<Search class="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
			<div class="relative min-w-0 flex-1">
				<input
					{id}
					name="search"
					type="search"
					autocomplete="off"
					maxlength={MAX_MESSAGE_LENGTH}
					placeholder=" "
					class="peer h-11 w-full bg-transparent text-lg outline-none"
					role="combobox"
					aria-expanded={open}
					aria-controls="{id}-results"
					aria-activedescendant={open && items[active] ? `${id}-${active}` : undefined}
					bind:this={input}
					bind:value
					on:input={() => (focused = true)}
					on:keydown={handleKeydown}
				/>
				<!-- Stands in for the placeholder. In a narrow box "our agent" wraps to a second line, which is cut off. -->
				<span
					class="pointer-events-none invisible absolute inset-0 overflow-hidden text-lg !leading-[2.75rem] text-muted-foreground peer-placeholder-shown:visible"
					aria-hidden="true"
				>
					<span class="whitespace-nowrap">Search or ask</span>
					<span class="whitespace-nowrap">our agent</span>
				</span>
			</div>
			<button
				type="submit"
				class="link-button link-button-main min-w-20 shrink-0 justify-center aria-disabled:pointer-events-none aria-disabled:opacity-50"
				aria-disabled={isAsked && active < 0 && $asker.status !== 'failed'}
			>
				{isAsked || (open && items[active] === ASK_AGENT) ? 'Ask' : 'Search'}
			</button>
		</div>
	</form>
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<div
		id="{id}-results"
		tabindex="-1"
		bind:this={resultsBox}
		class="mt-2 overflow-hidden rounded-xl border bg-popover outline-none {floating
			? 'absolute inset-x-0 top-full z-20 shadow-lg'
			: ''}"
		hidden={!open}
		on:mousedown={keepFocus}
		on:click={(event) => recorder.pressed(event)}
		on:auxclick={(event) => recorder.pressed(event)}
	>
		{#if failed}
			<p class="p-4 text-sm" role="status">Search isn't working right now, so please try again.</p>
		{:else if results}
			{#if isAsked}
				<svelte:component this={AgentAnswer} state={$asker} hasResults={items.length > 0} bind:isWritten on:retry={ask} />
			{/if}
			<ul
				role="listbox"
				aria-label="Results"
				class="max-h-[min(380px,50vh)] overflow-y-auto {items.length ? 'py-1' : ''}"
			>
				{#each items as item, i (item.href)}
					{#if item.heading}
						<li role="presentation" class="px-4 pb-1 pt-3 text-xs text-muted-foreground">
							{item.heading}
						</li>
					{/if}
					<li id="{id}-{i}" role="option" aria-selected={i === active}>
						<!-- Not one svelte:element: Svelte 4 then leaves the id and highlight of its row behind -->
						{#if item === ASK_AGENT}
							<button
								type="button"
								on:click={ask}
								class="row w-full"
								class:is-active={i === active}
							>
								<span
									class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950"
									aria-hidden="true"><Dome class="h-4 w-4" /></span
								>
								<span class="min-w-0 flex-1">
									<span class="text-link font-semibold">{item.title}</span>
									<span class="block truncate text-sm text-muted-foreground">“{query}”</span>
								</span>
								{#if i === active}
									<span class="enter" aria-hidden="true">
										Enter to ask <CornerDownLeft class="h-3 w-3" />
									</span>
								{/if}
							</button>
						{:else}
							<a
								href={item.href}
								class="row"
								class:is-active={i === active}
								data-sveltekit-reload={isChartPath(item.href) || undefined}
							>
								<span class="min-w-0 flex-1">
									<span class="text-link font-semibold">{item.title}</span>
									{#if item.by}
										<span class="text-sm text-muted-foreground">{item.by}</span>
									{/if}
									{#if item.detail}
										<span
											class="block text-sm text-muted-foreground {item.isWrapped ? '' : 'truncate'}"
											>{item.detail}</span
										>
									{/if}
									{#if item.note}
										<span class="block text-sm text-muted-foreground">{item.note}</span>
									{/if}
								</span>
								{#if i === active}
									<span class="enter" aria-hidden="true">
										Enter to open <CornerDownLeft class="h-3 w-3" />
									</span>
								{/if}
							</a>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>

<style lang="postcss">
	.row {
		@apply flex items-center gap-3 px-4 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40;
	}

	.row.is-active {
		@apply bg-emerald-50 dark:bg-emerald-950/40;
	}

	/* The box says it to screen readers. Phones have the button instead. */
	.enter {
		@apply hidden shrink-0 items-center gap-1 rounded-md border bg-card px-2 py-1 text-xs text-muted-foreground sm:flex;
	}
</style>
