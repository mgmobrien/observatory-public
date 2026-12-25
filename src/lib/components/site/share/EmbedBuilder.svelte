<script lang="ts">
	// Where people set up one of our charts for their own page. The preview is the real thing, in a
	// frame, and it follows the code as well, so that whoever changes the code sees what it does.
	import Check from 'lucide-svelte/icons/check';
	import Copy from 'lucide-svelte/icons/copy';
	import X from 'lucide-svelte/icons/x';
	import { createEventDispatcher, onMount } from 'svelte';
	import { longDate } from '$lib/downloads/axis';
	import type { EmbedData } from '$lib/embed/document';
	import { LOOK_CHOICES } from '$lib/embed/looks';
	import {
		DEFAULTS,
		LEAST_HEIGHT,
		SHAPES,
		SIZES,
		changeCode,
		embedPath,
		highlightName,
		pictureCode,
		readCode,
		websiteCode,
		type EmbedOptions,
		type EmbedTheme
	} from '$lib/embed/options';
	import type { ShareChoice } from '$lib/share';

	export let path: string;
	export let chart: string;
	export let choice: ShareChoice = {};
	export let title: string;

	const dispatch = createEventDispatcher<{ close: void }>();
	const SOME = 12;

	let dialog: HTMLDialogElement;
	let frame: HTMLIFrameElement;
	let stage: DOMRectReadOnly | undefined;

	let shown = { page: path, chart, choice, options: { ...DEFAULTS } as EmbedOptions };
	let kind: 'website' | 'picture' = 'website';
	let about: EmbedData | null = null;
	/** The last day we have numbers for, once a chart that stays up to date has said so */
	let today = '';
	let loading = true;
	let failed = false;
	let copied = false;
	let refused = false;
	let lost = false;
	let edited = false;
	let code = '';
	let another = '';

	$: options = shown.options;
	$: address = embedPath(shown.page, shown.chart, shown.choice, options);
	$: if (address) loading = true;
	$: named = { ...shown, title: (options.on ? about?.finding : about?.title) ?? title };
	$: bothThemes = (about?.themes.length ?? 0) > 1;
	$: if (!edited) code = kind === 'website' ? websiteCode(named) : pictureCode(named, bothThemes);
	$: if (code) copied = false;

	// Of the theme that the preview shows, which follows this page when both are drawn
	$: tints = tintsOf(about);
	function tintsOf(data: EmbedData | null) {
		const { light, dark } = data?.tints ?? {};
		return (document.documentElement.classList.contains('dark') ? (dark ?? light) : (light ?? dark)) ?? [];
	}
	$: names = about?.names ?? [];
	$: missing = about?.missing ?? [];
	$: isOn = (name: string) => options.highlight.some((one) => one.toLowerCase() === highlightName(name).toLowerCase());
	$: chips = [...names.slice(0, SOME), ...names.slice(SOME).filter(isOn)];

	$: room = stage?.width ?? 0;
	$: tallest = stage?.height ?? 0;
	// The frame is as wide as there is room, and shrinks as a whole where it would be too high
	$: [across, down] = SIZES[options.shape].ratio.split('/').map(Number);
	$: width = Math.max(320, Math.min(room, options.shape === 'wide' ? 820 : 560));
	$: height = Math.max(options.shape === 'wide' ? LEAST_HEIGHT : 0, (width * (down || 1)) / across);
	$: scale = room ? Math.min(1, room / width, tallest / height) : 1;

	onMount(() => {
		dialog.showModal();
		// A press on the dimmed page around it. Escape closes it by itself.
		dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
		const { overflow } = document.documentElement.style;
		document.documentElement.style.overflow = 'hidden';
		return () => (document.documentElement.style.overflow = overflow);
	});

	function set(change: Partial<EmbedOptions>) {
		shown = { ...shown, options: { ...shown.options, ...change } };
		lost = false;
		// A picture for light and dark pages is other code than one for either, so it is written anew
		if (edited && kind === 'website') code = changeCode(code, shown);
		else edited = false;
	}
	function write(kindNow: typeof kind) {
		kind = kindNow;
		edited = false;
		lost = false;
	}
	function onEdit(event: { currentTarget: HTMLTextAreaElement }) {
		code = event.currentTarget.value;
		edited = true;
		const found = readCode(code);
		lost = !found;
		if (!found) return;
		const theme: EmbedTheme = kind === 'picture' && code.includes('<picture') ? 'auto' : found.options.theme;
		shown = { ...found, options: { ...found.options, theme } };
	}

	function onLoad() {
		const page = frame.contentDocument;
		const text = page?.getElementById('about')?.textContent;
		// An empty page comes before the chart in some browsers
		if (!text && !page?.body?.textContent?.trim()) return;
		loading = false;
		failed = !text;
		if (!text) return;
		about = JSON.parse(text);
		if (!options.on) today = about!.date;
	}

	function recolor(at: number, color: string) {
		const colors = tints.slice(0, Math.max(at + 1, options.colors.length)).map((tint) => tint.color.replace('#', ''));
		colors[at] = color.replace('#', '');
		set({ colors: colors.slice(0, 8) });
	}
	function toggle(name: string) {
		const asked = highlightName(name);
		if (!asked) return;
		set({
			highlight: isOn(name)
				? options.highlight.filter((one) => one.toLowerCase() !== asked.toLowerCase())
				: [...options.highlight, asked].slice(-8)
		});
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			refused = false;
		} catch {
			refused = true;
		}
	}

	const THEME_NAMES = [
		['auto', 'Both'],
		['light', 'Light'],
		['dark', 'Dark']
	] as const;
	const SHAPE_NAMES = { wide: 'Wide', square: 'Square', tall: 'Tall' };
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="embed-heading"
	class="m-auto h-dvh max-h-none w-screen max-w-none bg-popover p-0 text-left text-popover-foreground backdrop:bg-black/60 sm:h-[min(46rem,94dvh)] sm:w-[min(70rem,95vw)] sm:rounded-2xl sm:border sm:shadow-2xl"
	on:close={() => dispatch('close')}
>
	<div class="grid h-full grid-rows-[auto_auto_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_minmax(0,1fr)_auto]">
		<div class="flex items-center justify-between border-b px-4 py-1.5 sm:px-5 lg:col-span-2">
			<h2 id="embed-heading" class="text-base font-semibold">Embed this chart</h2>
			<button type="button" class="-mr-2 p-3 text-muted-foreground hover:text-foreground" aria-label="Close" on:click={() => dialog.close()}
				><X class="h-5 w-5" aria-hidden="true" /></button
			>
		</div>

		<div class="stage h-[38dvh] p-3 sm:p-5 lg:h-auto" class:see-through={options.background === 'none'}>
			<div class="flex h-full w-full items-center justify-center overflow-hidden" bind:contentRect={stage}>
				{#if room}
					<div class="shrink-0" style="width:{width * scale}px;height:{height * scale}px">
						<iframe
							bind:this={frame}
							src={address}
							title="Preview of the chart"
							class="origin-top-left rounded-xl transition-opacity duration-200 {loading ? 'opacity-50' : ''}"
							style="width:{width}px;height:{height}px;transform:scale({scale})"
							on:load={onLoad}
						></iframe>
					</div>
				{/if}
			</div>
		</div>

		<div class="space-y-5 overflow-y-auto overflow-x-hidden border-t px-4 py-4 sm:px-5 lg:border-l lg:border-t-0" data-controls>
			<fieldset>
				<legend>Look</legend>
				<div class="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0">
					{#each LOOK_CHOICES as { id, name, about: words, swatch } (id)}
						<button type="button" class="option shrink-0" aria-pressed={options.look === id} title={words} on:click={() => set({ look: id })}>
							<svg viewBox="0 0 26 18" class="h-[18px] w-[26px] rounded-[4px] ring-1 ring-black/15 dark:ring-white/25" aria-hidden="true">
								<rect width="26" height="18" fill={swatch[0]} />
								<path d="M0 13 6 9l5 2 7-7 8 3" fill="none" stroke={swatch[1]} stroke-width="2" />
								<path d="M0 16 8 14l8 1 10-4" fill="none" stroke={swatch[2]} stroke-width="1.6" />
							</svg>{name}</button
						>
					{/each}
				</div>
			</fieldset>

			<fieldset>
				<legend>Numbers</legend>
				<div class="flex gap-2">
					<button type="button" class="option flex-1" aria-pressed={!options.on} on:click={() => set({ on: '' })}>Live</button>
					<button
						type="button"
						class="option flex-1"
						aria-pressed={!!options.on}
						disabled={!today && !options.on}
						on:click={() => set({ on: today })}>Frozen</button
					>
				</div>
				<p class="hint">
					{options.on
						? `It keeps showing how things looked on ${longDate(options.on)}, and says so.`
						: 'It updates every day with our newest numbers.'}
				</p>
			</fieldset>

			{#if tints.length === 1 && !tints[0].name}
				<fieldset>
					<legend>Color</legend>
					<label class="option w-fit"
						><input type="color" value={tints[0].color} on:change={(event) => recolor(0, event.currentTarget.value)} />Pick a color</label
					>
				</fieldset>
			{/if}
			{#if names.length > 1}
				<fieldset>
					<legend>{tints.length > 1 ? 'Highlight and colors' : 'Highlight'}</legend>
					<ul class="flex flex-wrap gap-2">
						{#each chips as name (name)}
							{@const at = tints.findIndex((tint) => tint.name === name)}
							<li class="chip" class:on={isOn(name)}>
								{#if at >= 0 && at < 8}
									<input
										type="color"
										value={tints[at].color}
										aria-label="Color of {name}"
										on:change={(event) => recolor(at, event.currentTarget.value)}
									/>
								{/if}
								<button type="button" aria-pressed={isOn(name)} on:click={() => toggle(name)}>{name}</button>
							</li>
						{/each}
					</ul>
					{#if names.length > SOME}
						<form
							class="mt-2 flex gap-2"
							on:submit|preventDefault={() => {
								if (another.trim() && !isOn(another)) toggle(another);
								another = '';
							}}
						>
							<input
								bind:value={another}
								list="embed-names"
								placeholder="Another plugin"
								aria-label="Highlight another plugin"
								class="min-w-0 flex-1 rounded-lg border bg-background px-3 text-base sm:text-sm"
							/>
							<datalist id="embed-names">
								{#each names.slice(SOME) as name (name)}<option value={name}></option>{/each}
							</datalist>
							<button class="option">Add</button>
						</form>
					{/if}
					<p class="hint">
						Press a name and the others fade.{tints.length > 1 ? ' Press a color to change it.' : ''}
					</p>
				</fieldset>
			{/if}
			{#if options.colors.length}
				<button type="button" class="text-link !mt-2 py-1 text-sm" on:click={() => set({ colors: [] })}>Use the usual colors</button>
			{/if}

			{#if bothThemes}
				<fieldset>
					<legend>Light or dark</legend>
					<div class="flex gap-2">
						{#each THEME_NAMES as [id, name] (id)}
							<button type="button" class="option flex-1" aria-pressed={options.theme === id} on:click={() => set({ theme: id })}>{name}</button>
						{/each}
					</div>
					{#if options.theme === 'auto'}<p class="hint">It turns dark for readers whose device or page is dark.</p>{/if}
				</fieldset>
			{/if}

			<fieldset>
				<legend>Shape</legend>
				<div class="flex gap-2">
					{#each SHAPES as id (id)}
						<button type="button" class="option flex-1" aria-pressed={options.shape === id} on:click={() => set({ shape: id })}>{SHAPE_NAMES[id]}</button>
					{/each}
				</div>
				<div class="mt-3 space-y-1 text-sm">
					<label class="flex min-h-9 items-center gap-2.5"
						><input type="checkbox" checked={options.title} on:change={(event) => set({ title: event.currentTarget.checked })} />Show the title</label
					>
					<label class="flex min-h-9 items-center gap-2.5"
						><input
							type="checkbox"
							checked={options.background === 'none'}
							on:change={(event) => set({ background: event.currentTarget.checked ? 'none' : '' })}
						/>Let your page’s background show through</label
					>
				</div>
			</fieldset>

			<fieldset>
				<legend>Code</legend>
				<div class="flex gap-2">
					<button type="button" class="option flex-1" aria-pressed={kind === 'website'} on:click={() => write('website')}>Website or note</button>
					<button type="button" class="option flex-1" aria-pressed={kind === 'picture'} on:click={() => write('picture')}>README</button>
				</div>
				<p class="hint">
					{kind === 'website'
						? 'It works on websites and in Obsidian notes, and shows values when someone points at it.'
						: 'A picture with a link, for GitHub and other places that don’t take frames.'}
				</p>
				<textarea
					value={code}
					on:input={onEdit}
					rows="7"
					spellcheck="false"
					autocapitalize="off"
					autocomplete="off"
					aria-label="Code to paste"
					class="mt-2 w-full resize-y rounded-lg border bg-background p-3 font-mono text-base leading-snug sm:text-xs sm:leading-relaxed"
				></textarea>
				{#if edited}
					<button type="button" class="text-link py-1 text-sm" on:click={() => write(kind)}>Undo my changes to the code</button>
				{/if}
				<details class="mt-2 text-sm">
					<summary class="text-link cursor-pointer py-1">What you can change in the code</summary>
					<p class="mt-1 text-muted-foreground">Change the address by hand and the preview follows. Put an <code>&amp;</code> between two parts.</p>
					<dl class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5">
						<dt>look=</dt>
						<dd>{LOOK_CHOICES.map(({ id }) => id).join(', ')}</dd>
						<dt>colors=</dt>
						<dd>up to eight, such as <code>ff5500,2266cc</code></dd>
						<dt>highlight=</dt>
						<dd>names or ids of plugins, such as <code>dataview,tasks</code></dd>
						<dt>theme=</dt>
						<dd>auto, light, dark</dd>
						<dt>shape=</dt>
						<dd>wide, square, tall</dd>
						<dt>title=</dt>
						<dd>off</dd>
						<dt>background=</dt>
						<dd>none, or a color such as <code>fff8e7</code></dd>
						<dt>on=</dt>
						<dd>the day it is frozen on. Only days on which someone froze this chart work.</dd>
					</dl>
					<p class="mt-2 text-muted-foreground">
						Width, corners and borders are in <code>style</code>, and those are all yours too.
					</p>
				</details>
			</fieldset>
		</div>

		<div class="border-t px-4 py-2.5 sm:px-5 lg:col-span-2 lg:flex lg:items-center lg:justify-end lg:gap-4">
			{#if refused}<p class="mb-1.5 text-sm lg:mb-0" role="alert">Your browser didn’t allow copying. Select the code and copy it by hand.</p>{/if}
			{#if lost}
				<p class="mb-1.5 text-sm lg:mb-0" role="alert">There is no address of a chart in this code, so the preview shows the last one that worked.</p>
			{:else if missing.length && !loading}
				<p class="mb-1.5 text-sm lg:mb-0" role="alert">Not in this chart, so nothing stands out for it: {missing.join(', ')}</p>
			{/if}
			{#if failed}<p class="mb-1.5 text-sm lg:mb-0" role="alert">This version of the chart isn’t available, so there is nothing to copy yet.</p>{/if}
			<!-- Not before the preview is there: that is what keeps the numbers of a frozen day -->
			<button
				type="button"
				class="link-button link-button-main w-full justify-center disabled:opacity-60 lg:w-56"
				disabled={loading || failed || lost}
				on:click={copy}
				>{#if copied}<Check class="h-4 w-4" aria-hidden="true" />Copied{:else}<Copy class="h-4 w-4" aria-hidden="true" />Copy the code{/if}</button
			>
			<p class="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</p>
		</div>
	</div>
</dialog>

<style lang="postcss">
	.stage {
		@apply bg-muted/60;
	}
	.see-through {
		@apply bg-background;
	}
	fieldset {
		@apply min-w-0;
	}
	legend {
		@apply mb-2 text-sm font-semibold;
	}
	.hint {
		@apply mt-2 text-sm text-muted-foreground;
	}
	.option {
		@apply inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border bg-card px-3 text-sm font-medium transition-colors hover:border-emerald-600 disabled:opacity-50;
	}
	.option[aria-pressed='true'],
	.chip.on {
		@apply border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200;
	}
	.chip {
		@apply inline-flex min-h-10 max-w-full items-center rounded-lg border bg-card pl-1 text-sm transition-colors hover:border-emerald-600;
	}
	.chip button {
		@apply min-h-10 truncate pl-2 pr-3;
	}
	input[type='color'] {
		@apply h-8 w-8 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-1;
	}
	input[type='checkbox'] {
		@apply h-4 w-4 accent-emerald-600;
	}
	dt,
	code {
		@apply font-mono text-[0.8em];
	}
	dt {
		padding-top: 0.15em;
	}
	dd {
		@apply text-muted-foreground;
	}
</style>
