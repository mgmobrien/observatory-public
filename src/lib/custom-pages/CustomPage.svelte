<script lang="ts">
	// Someone's page over the whole window, with one bar of ours above it. The bar must always say
	// that a visitor made it, because we don't check these pages.
	import { onMount } from 'svelte';
	import CustomFrame from './CustomFrame.svelte';
	import { askForFix } from './ask';

	export let html: string;
	export let name: string;
	/** Where an agent saves a new version, when the page is saved with us */
	export let where = '';

	let problem = '';
	let said = '';

	export async function copy(text: string, done: string) {
		try {
			await navigator.clipboard.writeText(text);
			said = done;
		} catch {
			said = "Your browser didn't let us copy";
		}
	}
	export const say = (words: string) => (said = words);

	onMount(() => {
		document.documentElement.classList.add('custom-page');
		return () => document.documentElement.classList.remove('custom-page');
	});
</script>

<div class="custom">
	<div
		class="flex flex-wrap items-center gap-x-5 gap-y-1 border-b bg-card px-4 py-2 text-sm"
		data-testid="custom-bar"
	>
		<a href="/" class="font-bold">Observatory</a>
		<span class="shrink-0">Made by a visitor, not by us</span>
		<span class="min-w-0 truncate text-muted-foreground">{name}</span>
		<span class="flex flex-wrap sm:ml-auto items-center gap-x-5 gap-y-1">
			<slot />
			<span role="status" class="text-muted-foreground">{said}</span>
		</span>
	</div>
	<slot name="notice" />
	{#if problem}
		<p class="border-b bg-card px-4 py-2 text-sm" role="alert">
			{problem}
			<button
				type="button"
				class="text-link"
				on:click={() => copy(askForFix(html, problem, where), 'Copied, now paste it to your assistant')}
				>Copy this for your agent</button
			>
		</p>
	{/if}
	<CustomFrame
		{html}
		title={name || 'Custom page'}
		class="min-h-0 flex-1"
		on:error={({ detail }) => (problem = `This page reports a problem: ${detail}`)}
		on:left={() => (problem = 'This page tried to show another site, so we closed it.')}
		on:refused={({ detail }) =>
			(problem = `Links here can lead to Observatory, Obsidian and GitHub, but not to ${detail}`)}
	/>
</div>

<style>
	.custom {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}
	:global(:is(.custom-page, .custom-page-soon) :is(body header, body footer, [data-breadcrumbs])) {
		display: none;
	}
</style>
