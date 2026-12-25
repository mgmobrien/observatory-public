<script lang="ts">
	// The Observatory agent at work, and then its answer. It shows at once that it was asked, says what it does,
	// and writes the answer out as it arrives. The pages it picked are listed by whoever uses this.
	import { createEventDispatcher, onDestroy } from 'svelte';
	import Check from 'lucide-svelte/icons/check';
	import Dome from '$lib/components/site/Dome.svelte';
	import { PREFILL_KEY } from '$lib/requests/api';
	import { isChartPath } from '$lib/share';
	import { BY_US, isOurs } from './api';
	import { toParts, type AskState } from './ask';

	export let state: AskState;
	/** Whether results are listed below */
	export let hasResults: boolean;
	/** Whether all of the answer is on the screen. Only read this. */
	export let isWritten = false;

	/** Text arrives in lumps. Showing it a little at a time makes it read as writing. */
	const LETTERS_PER_SECOND = 140;
	let shown = state.status === 'answered' ? state.text.length : 0;
	let frame = 0;

	/** `retry`: asks the same question again */
	const dispatch = createEventDispatcher<{ retry: void }>();

	/** The feedback form, with a start that says what was asked */
	$: started = state.answer
		? `I asked “${state.question}” and the answer didn't help, because `
		: `I couldn't find this: ${state.question}`;
	$: feedback = `/requests#${PREFILL_KEY}=${encodeURIComponent(started)}`;
	$: isWorking = state.status === 'thinking' || state.status === 'writing';
	$: write(state);
	$: parts = toParts(state.text, state.textLinks, Math.floor(shown));
	$: isWritten = state.status === 'answered' && shown >= state.text.length;

	function write({ status, text }: AskState) {
		if (status === 'thinking') shown = 0;
		if (typeof window === 'undefined' || frame || shown >= text.length) return;
		// An answer we already had, and people who asked for less motion, get all of it at once
		const isAtOnce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (isAtOnce) shown = text.length;
		else frame = requestAnimationFrame((now) => step(now, now));
	}

	function step(before: number, now: number) {
		frame = 0;
		// Catches up when far behind
		const behind = state.text.length - shown;
		const speed = Math.max(LETTERS_PER_SECOND, behind * 1.5);
		shown = Math.min(state.text.length, shown + ((now - before) / 1000) * speed);
		if (shown < state.text.length) frame = requestAnimationFrame((next) => step(now, next));
	}

	onDestroy(() => {
		if (frame) cancelAnimationFrame(frame);
	});
</script>

<div class="agent p-4" class:is-working={isWorking} aria-busy={isWorking}>
	<!-- Read aloud once each, instead of every time a few letters arrive -->
	<p class="sr-only" role="status">
		{#if isWorking}The Observatory agent is thinking.{:else if state.answer}The Observatory agent
			has answered.{/if}
	</p>
	<div class="flex items-center gap-2.5">
		<span class="face" aria-hidden="true"><Dome class="h-4 w-4" /></span>
		<span class="font-semibold">Observatory agent</span>
	</div>

	{#if state.status === 'thinking'}
		<div class="mt-3 space-y-1.5 text-base">
			{#if state.searches.length}
				<p class="flex items-start gap-2 text-muted-foreground">
					<Check class="mt-1 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
					Searched for {state.searches.join(', ')}
				</p>
				<p class="shimmer w-fit font-medium">
					Reading about {state.pluginCount.toLocaleString('en-US')}
					{state.pluginCount === 1 ? 'plugin' : 'plugins'}…
				</p>
			{:else}
				<p class="shimmer w-fit font-medium">Thinking…</p>
			{/if}
		</div>
	{:else if state.text}
		<p class="mt-3 text-base leading-relaxed sm:text-lg sm:leading-relaxed">
			{#each parts as { words, href }}{#if href}<a
						class="text-link"
						{href}
						data-sveltekit-reload={isChartPath(href) || undefined}>{words}</a
					>{:else}{words}{/if}{/each}{#if !isWritten}<span class="caret" aria-hidden="true" />{/if}
		</p>
		<!-- Someone who may be in danger isn't asked for feedback -->
		{#if isWritten && !state.answer?.isUrgent}
			<p class="mt-2 text-xs text-muted-foreground">
				<!-- Otherwise it stands beside Relay in the links -->
				{#if state.answer?.hasRelay && !state.answer.links.some(isOurs)}
					Relay is made {BY_US}.
				{/if}
				<a class="text-link" href={feedback}>Tell us if this isn't what you needed</a>
			</p>
		{/if}
	{:else}
		<p class="mt-3 text-base" role="status">
			{#if state.status === 'failed'}
				I can't answer right now, but you can
				<button type="button" class="text-link" on:click={() => dispatch('retry')}>try again</button
				>.
			{:else}
				I don't have anything that really fits that.
			{/if}
			{#if hasResults}
				These come closest, or you can
				<a class="text-link" href={feedback}>tell us what is missing</a>.
			{:else}
				You could <a class="text-link" href="/categories">browse the categories</a>,
				<a class="text-link" href="/guides">read a guide</a> or
				<a class="text-link" href={feedback}>tell us what is missing</a>.
			{/if}
		</p>
	{/if}
</div>

<style lang="postcss">
	.agent {
		@apply bg-gradient-to-b from-emerald-50 to-transparent dark:from-emerald-950/50;
	}

	.face {
		@apply relative flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950;
	}

	.is-working .face::after {
		content: '';
		@apply absolute inset-0 rounded-full border-2 border-emerald-600 dark:border-emerald-400;
		animation: ripple 1.4s ease-out infinite;
	}

	.shimmer {
		background: linear-gradient(
				90deg,
				hsl(var(--muted-foreground)) 35%,
				theme('colors.emerald.400') 50%,
				hsl(var(--muted-foreground)) 65%
			)
			100% 0 / 300% 100%;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		animation: shimmer 1.8s linear infinite;
	}

	.caret {
		@apply ml-0.5 inline-block h-[1.1em] w-0.5 bg-emerald-600 align-text-bottom dark:bg-emerald-400;
		animation: blink 0.9s steps(2, jump-none) infinite;
	}

	@keyframes ripple {
		from {
			opacity: 0.8;
		}
		to {
			opacity: 0;
			transform: scale(1.7);
		}
	}

	@keyframes shimmer {
		to {
			background-position: 0 0;
		}
	}

	@keyframes blink {
		to {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.face::after,
		.shimmer,
		.caret {
			animation: none !important;
		}
	}
</style>
