<script lang="ts">
	// Shows the first part of a long list, with a button at its end for the rest. The whole list is in
	// the page, for search engines, agents and browsers without scripts. Give every entry past
	// `limit` the class `rest`. See "One thing leads" in docs/style-guide.md.
	/** How many entries there are, and how many show at first */
	export let count: number;
	export let limit: number;
	/** What the button calls them, as in "Show all 56 plugins" */
	export let things: string;

	let open = false;
	let list: HTMLElement;

	function show() {
		open = true;
		// The button is gone, so the keyboard goes on with the first entry that wasn't there before
		requestAnimationFrame(() => list.querySelector<HTMLElement>('.rest a')?.focus({ preventScroll: true }));
	}
</script>

<div bind:this={list} class="long-list" class:open><slot /></div>
{#if count > limit && !open}
	<button type="button" class="show-rest link-button mt-2" on:click={show}
		>Show all {count.toLocaleString('en-US')} {things}</button
	>
{/if}

<style>
	.show-rest {
		display: none;
	}
	@media (scripting: enabled) {
		.long-list:not(.open) :global(.rest) {
			display: none;
		}
		.show-rest {
			display: inline-flex;
		}
	}
</style>
