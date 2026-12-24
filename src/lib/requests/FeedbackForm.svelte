<script lang="ts">
	// Where people tell us what is missing or wrong. Agents send theirs to the same address.
	import { tick } from 'svelte';
	import { Check, Send } from 'lucide-svelte';
	import { MAX_MESSAGE_LENGTH, REQUESTS_PATH, type RequestMessage } from './api';

	export let message = '';

	/** Ways to begin, for people who face an empty box */
	const STARTS = ["I couldn't find ", 'This looks wrong: ', 'I wish this site '];
	const COUNT_FROM = MAX_MESSAGE_LENGTH - 100;

	let status: 'writing' | 'sending' | 'sent' = 'writing';
	let problem = '';
	let field: HTMLTextAreaElement;
	let thanks: HTMLElement;

	function begin(start: string) {
		message = start;
		field.focus();
	}

	async function send() {
		if (status === 'sending') return;
		if (!message.trim()) {
			problem = 'Write something first.';
			field.focus();
			return;
		}
		status = 'sending';
		problem = '';
		try {
			const body: RequestMessage = { message, from: 'person' };
			const response = await fetch(REQUESTS_PATH, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			if (response.status === 429) {
				problem = 'That was a lot of messages at once. Please try again in 10 minutes.';
			} else if (!response.ok) {
				throw new Error(`Status ${response.status}`);
			}
		} catch {
			problem = "Your message didn't get through. It is still here, so please try again.";
		}
		status = problem ? 'writing' : 'sent';
		if (problem) return;
		message = '';
		await tick();
		thanks.focus();
	}

	async function writeAnother() {
		status = 'writing';
		await tick();
		field.focus();
	}
</script>

{#if status === 'sent'}
	<div class="pane flex flex-col items-center gap-3 px-6 py-12 text-center">
		<span
			class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950"
			aria-hidden="true"><Check class="h-6 w-6" /></span
		>
		<h2 class="text-xl font-semibold outline-none" tabindex="-1" bind:this={thanks}>
			Thank you, we got your message
		</h2>
		<button type="button" class="link-button" on:click={writeAnother}>Write another</button>
	</div>
{:else}
	<form
		class="pane focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/20 dark:focus-within:border-emerald-500"
		on:submit|preventDefault={send}
	>
		<label class="sr-only" for="feedback">Your message</label>
		<textarea
			id="feedback"
			rows="5"
			maxlength={MAX_MESSAGE_LENGTH}
			placeholder="Tell us in your own words"
			class="block w-full resize-y rounded-t-xl bg-transparent p-4 text-lg outline-none placeholder:text-muted-foreground sm:p-5"
			aria-describedby={problem ? 'feedback-problem' : undefined}
			bind:this={field}
			bind:value={message}
		/>
		<div class="flex flex-wrap items-center gap-2 p-3 sm:px-4 sm:pb-4">
			{#if !message}
				{#each STARTS as start}
					<button
						type="button"
						class="min-h-9 rounded-full border px-3 text-sm text-emerald-700 hover:border-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40"
						on:click={() => begin(start)}>{start.trim().replace(/:$/, '')}…</button
					>
				{/each}
			{:else if message.length >= COUNT_FROM}
				<p class="text-sm text-muted-foreground">
					{MAX_MESSAGE_LENGTH - message.length} characters left
				</p>
			{/if}
			<button
				type="submit"
				class="link-button link-button-main ml-auto"
				aria-disabled={status === 'sending'}
			>
				{status === 'sending' ? 'Sending…' : 'Send'}
				<Send class="h-4 w-4" aria-hidden="true" />
			</button>
		</div>
		<p
			id="feedback-problem"
			role="alert"
			class="px-4 text-sm text-red-700 dark:text-red-400 {problem ? 'pb-4' : ''}"
		>
			{problem}
		</p>
	</form>
{/if}
