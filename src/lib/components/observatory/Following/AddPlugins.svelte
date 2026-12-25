<script lang="ts">
	// Finds plugins by name, or reads a list pasted from Obsidian. All of it happens in the browser.
	import Check from 'lucide-svelte/icons/check';
	import Plus from 'lucide-svelte/icons/plus';
	import Search from 'lucide-svelte/icons/search';
	import { describePaste, findPlugins, readPluginList, type FollowedPlugin } from '$lib/following';

	/** null until the list of plugins has loaded */
	export let plugins: FollowedPlugin[] | null;
	export let picks: string[];
	export let failed: boolean;
	/** Called as soon as someone seems about to need the list of plugins */
	export let load: () => void;
	export let add: (ids: string[]) => void;
	/** Called with what to tell someone after a paste added plugins */
	export let pastedList: (text: string) => void;
	export let showList: () => void;

	const LIMIT = 6;
	let query = '';
	let pasted = '';
	/** Why a paste added nothing */
	let problem = '';

	$: listed = plugins?.filter(({ lastListed }) => !lastListed) ?? [];
	$: matches = findPlugins(listed, query, LIMIT);
	$: searching = query.trim().length > 0;

	function addFirst(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		const first = matches.find(({ id }) => !picks.includes(id));
		if (first) add([first.id]);
	}

	function addPasted() {
		if (!plugins) return;
		const { found, missing } = readPluginList(pasted, plugins);
		const added = found.filter((id) => !picks.includes(id));
		const text = describePaste(added.length, found.length - added.length, missing);
		if (!added.length) {
			problem = text;
			return;
		}
		pasted = '';
		add(added);
		pastedList(text);
	}
</script>

<div class="grid gap-x-12 gap-y-8 lg:grid-cols-2">
	<div class="min-w-0">
		<label class="font-semibold" for="follow-search">Find a plugin</label>
		<div
			class="mt-2 flex items-center gap-2 rounded-xl border border-zinc-300 bg-card px-4 focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/20 dark:border-zinc-700 dark:focus-within:border-emerald-500"
		>
			<Search class="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
			<input
				id="follow-search"
				type="search"
				autocomplete="off"
				placeholder="Plugin or author"
				class="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
				bind:value={query}
				on:focus={load}
				on:keydown={addFirst}
			/>
		</div>
		<div aria-live="polite">
			{#if searching && failed}
				<p class="mt-3 text-sm">The list of plugins didn't load. Please reload the page to try again.</p>
			{:else if searching && !plugins}
				<p class="mt-3 text-sm text-muted-foreground">Loading the list of plugins…</p>
			{:else if searching && !matches.length}
				<p class="mt-3 text-sm">No plugin has that name or author, but fewer letters may find it.</p>
			{/if}
		</div>
		{#if searching && matches.length}
			<ul class="pane mt-3 divide-y" aria-label="Matching plugins">
				{#each matches as plugin (plugin.id)}
					{@const following = picks.includes(plugin.id)}
					<li>
						<button
							type="button"
							class="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left transition-colors enabled:hover:bg-emerald-50 dark:enabled:hover:bg-emerald-950/40"
							disabled={following}
							on:click={() => add([plugin.id])}
						>
							<span class="min-w-0">
								<span class="block truncate font-semibold">{plugin.name}</span>
								<span class="block truncate text-sm text-muted-foreground">by {plugin.author}</span>
							</span>
							<span
								class="flex shrink-0 items-center gap-1.5 text-sm font-medium {following
									? 'text-muted-foreground'
									: 'text-emerald-700 dark:text-emerald-400'}"
							>
								{#if following}
									<Check class="h-4 w-4" aria-hidden="true" /> Following
								{:else}
									<Plus class="h-4 w-4" aria-hidden="true" /> Follow
								{/if}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		{#if searching && picks.length}
			<button type="button" class="text-link mt-3 text-sm font-medium" on:click={showList}
				>See your list of {picks.length}</button
			>
		{/if}
	</div>

	<div class="min-w-0">
		<label class="font-semibold" for="follow-paste">Or add everything you have installed</label>
		<p class="mt-1 text-sm text-muted-foreground" id="follow-paste-help">
			In Obsidian, open the command palette, run “Show debug info” and copy the text. Paste it here and
			we'll pick out your plugins without the text leaving your browser.
		</p>
		<textarea
			id="follow-paste"
			rows="3"
			spellcheck="false"
			autocomplete="off"
			aria-describedby="follow-paste-help"
			placeholder="Paste the debug info here"
			class="mt-3 block w-full rounded-xl border bg-card p-3 font-mono text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/20"
			bind:value={pasted}
			on:focus={load}
			on:input={() => (problem = '')}
		></textarea>
		<button
			type="button"
			class="link-button mt-3 disabled:opacity-50"
			disabled={!pasted.trim() || !plugins}
			on:click={addPasted}>Add these plugins</button
		>
		<p class="mt-3 break-words text-sm" aria-live="polite">{problem}</p>
	</div>
</div>
