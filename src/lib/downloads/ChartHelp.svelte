<script lang="ts">
	// What someone may want to know before relying on a chart's numbers, behind a small button. It
	// opens on a click, a tap or a key, and needs no scripts.
	export let label = 'About these numbers';
	let help: HTMLDetailsElement;
	const close = () => help.open && (help.open = false);
</script>

<svelte:window
	on:click={(event) => !help.contains(event.target instanceof Node ? event.target : null) && close()}
	on:keydown={(event) => event.key === 'Escape' && close()}
/>

<details bind:this={help} class="relative inline-block shrink-0 align-middle text-sm font-normal tracking-normal {$$props.class ?? ''}">
	<summary
		class="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
		aria-label={label}
		title={label}
	>
		<span class="grid h-[1.1rem] w-[1.1rem] place-items-center rounded-full border border-current text-[0.7rem] font-semibold leading-none" aria-hidden="true">?</span>
	</summary>
	<div
		class="z-40 space-y-2 rounded-xl border bg-popover p-4 text-left leading-relaxed text-popover-foreground shadow-xl max-sm:fixed max-sm:inset-x-3 max-sm:bottom-3 sm:absolute sm:right-0 sm:top-10 sm:w-80"
	>
		<slot />
	</div>
</details>
