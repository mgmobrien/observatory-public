<script lang="ts">
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import LiveCategories from '$lib/guides/LiveCategories.svelte';
	import { fastest, partText, timesText } from '$lib/guides/live';

	export let data;

	$: ({ slug, lead, body, sources, live } = data);
	$: top = live?.rows[0];
	$: quickest = live ? fastest(live.rows) : undefined;
</script>

<!-- The text is our own, from src/lib/guides/short -->
<GuideLayout {slug} {sources}>
	<svelte:fragment slot="lead"
		>{#if live && top && quickest}<a href="/categories/{top.id}">{top.name}</a> went from {partText(top.from)} to {partText(top.to)}
			of all plugin downloads in twelve months, the biggest gain of any kind of plugin{#if quickest.id === top.id}, and with {timesText(top.times)}
				the downloads of the year before, it also grew most by itself.{:else}. By its own downloads,
				<a href="/categories/{quickest.id}">{quickest.name}</a> grew most, to {timesText(quickest.times)} those of the year before.{/if}{:else}{@html lead}{/if}</svelte:fragment
	>
	{#if live}
		<LiveCategories {...live} />
		{@html `<p>${lead}</p>`}
	{/if}
	{@html body}
</GuideLayout>

<style lang="postcss">
	/* Tables and the drawn note come from the Markdown, so their tags have no class of ours */
	:global(.guide .wide-table) {
		max-width: 900px;
		margin: 18px 0;
		overflow-x: auto;
	}
	:global(.guide .wide-table table) {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
	}
	:global(.guide .wide-table th),
	:global(.guide .wide-table td) {
		padding: 10px 14px 10px 0;
		border-bottom: 1px solid hsl(var(--border));
		text-align: left;
		vertical-align: top;
	}
	:global(.guide .wide-table th) {
		font-weight: 600;
	}
	:global(.guide pre) {
		max-width: 680px;
	}
	:global(.guide .margin-note) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 11rem);
		gap: 0 28px;
		max-width: 680px;
		margin: 24px 0 8px;
		padding: 18px 0;
		border-top: 1px solid hsl(var(--border));
		border-bottom: 1px solid hsl(var(--border));
	}
	:global(.guide .margin-note aside) {
		padding-left: 12px;
		border-left: 2px solid hsl(var(--border));
		font-size: 14px;
		line-height: 1.45;
		color: hsl(var(--muted-foreground));
	}
</style>
