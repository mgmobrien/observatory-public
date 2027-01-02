<script lang="ts">
	import { tick } from 'svelte';
	import CopyMessage from '$lib/components/site/CopyMessage.svelte';
	import { adviceOn, formFor, formWith, MAX_TEXT } from '$lib/visitor-lines';
	import { ASK_AGENT } from '$lib/visitor-loadouts';

	export let id: string;
	export let name: string;

	let form: 'use' | 'stopped' | null = null;
	let why = '';
	let instead = '';
	let field: HTMLTextAreaElement;
	/** Advice waits until someone tries to go on */
	let tried = false;

	$: left = MAX_TEXT - [...why.trim()].length;
	$: advice = left < 0 ? `Take out ${-left} ${left === -1 ? 'character' : 'characters'}.` : adviceOn(why);
	$: id, close();

	function close() {
		form = null;
		why = instead = '';
		tried = false;
	}

	async function write(next: 'use' | 'stopped') {
		form = next;
		tried = false;
		await tick();
		field.focus();
	}

	function advise() {
		tried = true;
		field.focus();
	}
</script>

<div class="mt-6" data-testid="add-line">
	<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
		<button type="button" class="link-button" aria-expanded={form === 'use'} on:click={() => write('use')}>I use {name}</button>
		<button type="button" class="link-button" aria-expanded={form === 'stopped'} on:click={() => write('stopped')}
			>I stopped using it</button
		>
	</div>
	<noscript>
		<p class="mt-2">
			The buttons need JavaScript. Without it, use the forms on GitHub:
			<a class="text-link" href={formFor('use', id)} rel="nofollow">I use {name}</a>,
			<a class="text-link" href={formFor('stopped', id)} rel="nofollow">I stopped using it</a>.
		</p>
	</noscript>
	{#if form}
		<div class="mt-3 max-w-2xl" data-testid="write-line">
			<label class="font-medium" for="line-why"
				>{form === 'use' ? 'What do you use it for, and why this one?' : 'Why did you stop using it?'}</label
			>
			<textarea
				id="line-why"
				class="mt-2 block w-full rounded-lg border bg-background p-3 text-base leading-relaxed"
				rows="3"
				dir="auto"
				aria-describedby="line-advice"
				bind:this={field}
				bind:value={why}
			></textarea>
			<p id="line-advice" class="mt-1 text-sm text-muted-foreground" aria-live="polite">
				{#if (tried || left < 0) && advice}<span class="font-medium text-foreground">{advice}</span>{:else if left <= 60}{left} characters left{/if}
			</p>
			{#if form === 'stopped'}
				<label class="mt-2 block font-medium" for="line-instead">What do you use instead?</label>
				<input
					id="line-instead"
					class="mt-2 block min-h-11 w-full rounded-lg border bg-background px-3 text-base"
					maxlength="60"
					placeholder="You can leave this empty"
					bind:value={instead}
				/>
			{/if}
			{#if why.trim()}
				<div class="mt-4 border-l-2 pl-4" data-testid="line-preview">
					<p class="text-sm text-muted-foreground">On this page, it will read</p>
					<p class="mt-1 break-words leading-relaxed">
						<span class="font-medium">Your GitHub name</span> <span dir="auto">“{why.trim()}”</span>
						{#if form === 'stopped' && instead.trim()}Now uses {instead.trim().replace(/[.\s]+$/, '')}.{/if}
					</p>
				</div>
			{/if}
			<div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
				<!-- Not a link while there is something to change, because every press of a link counts as a click -->
				{#if advice}
					<button type="button" class="link-button link-button-main" on:click={advise}>Post it with GitHub</button>
				{:else}
					<a
						class="link-button link-button-main"
						href={formWith(form, id, { why, instead })}
						target="_blank"
						rel="nofollow noopener">Post it with GitHub</a
					>
				{/if}
				<button type="button" class="link-button" on:click={close}>Cancel</button>
			</div>
			<p class="mt-2 text-sm text-muted-foreground">
				GitHub opens with your words filled in, and they are public once you press Create there.
			</p>
		</div>
	{/if}
	<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
		Your line appears here within a day, under your GitHub name. You can send another to change it, or <a
			class="text-link"
			href={formFor('remove', id)}
			rel="nofollow">take it off</a
		>, and our <a class="text-link" href="/privacy#what-you-use">privacy page</a> says what we keep.
	</p>
	<details class="mt-3">
		<summary class="cursor-pointer py-2 font-medium">Have your agent add everything you use</summary>
		<div class="mt-1 max-w-3xl">
			<p>
				Give your AI agent this message. You get a page with all your plugins, and your reasons appear on each plugin’s
				page.
			</p>
			<CopyMessage message={ASK_AGENT} />
		</div>
	</details>
	<details>
		<summary class="cursor-pointer py-2 font-medium">How this works</summary>
		<div class="mt-1 max-w-3xl space-y-3 leading-relaxed">
			<p>
				<strong class="font-semibold">Do we check that people really use it?</strong> Mostly we can’t, so a line
				marked “Their word” is only what someone told us here, while the others link to what the person published.
			</p>
			<p>
				<strong class="font-semibold">Why are there no stars?</strong> An average of two or three ratings tells
				you very little. What someone used a plugin for, and why they stopped, helps you see whether your case
				is the same.
			</p>
			<p>
				<strong class="font-semibold">Can makers add their own plugin?</strong> Yes, but their lines are marked, come last
				and aren’t counted, and the same goes for people who make another plugin for the same job. No line changes a plugin’s
				place in our lists.
			</p>
			<p>
				<strong class="font-semibold">What do we remove?</strong> We remove spam, attacks on people, private details and
				fakes. We never remove a line for being negative.
			</p>
		</div>
	</details>
</div>
