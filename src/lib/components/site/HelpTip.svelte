<script lang="ts">
	// A small question mark beside a chart, with the one thing that someone could misread without it.
	// It opens under the mouse, on a tap and from the keyboard. Most charts need none: see "Let the
	// chart speak for itself" in docs/charts.md. The words are always in the page, for screen
	// readers and for whoever reads it as text.
	import CircleHelp from 'lucide-svelte/icons/circle-help';
	import { tick } from 'svelte';

	/** What the help is about, for screen readers */
	export let label = 'About this chart';
	/** One paragraph for each. What doesn't apply is left out, and without any there is no button. */
	export let notes: (string | false | null | undefined)[] = [];

	const id = `help-${Math.random().toString(36).slice(2, 9)}`;
	let around: HTMLElement;
	let panel: HTMLElement;
	let hovered = false;
	let pinned = false;
	let shift = 0;
	let above = false;

	$: said = notes.filter(Boolean);
	$: open = hovered || pinned;
	$: if (open) place();

	/** Keeps the box on the screen */
	async function place() {
		shift = 0;
		above = false;
		await tick();
		if (!panel) return;
		const { left, right, bottom, height } = panel.getBoundingClientRect();
		const edge = document.documentElement.clientWidth - 12;
		shift = left < 12 ? 12 - left : right > edge ? edge - right : 0;
		above = bottom > innerHeight - 12 && around.getBoundingClientRect().top > height + 80;
	}
	const close = () => (hovered = pinned = false);
</script>

<svelte:window
	on:keydown={(event) => open && event.key === 'Escape' && close()}
	on:click={(event) => pinned && event.target instanceof Node && !around.contains(event.target) && close()}
/>

{#if said.length || $$slots.default}
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
	bind:this={around}
	class="relative inline-flex shrink-0 text-sm font-normal tracking-normal {$$props.class ?? ''}"
	on:pointerenter={(event) => event.pointerType === 'mouse' && (hovered = true)}
	on:pointerleave={() => (hovered = false)}
	on:focusout={({ relatedTarget }) => relatedTarget instanceof Node && !around.contains(relatedTarget) && (pinned = false)}
>
	<button
		type="button"
		class="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground"
		aria-label={label}
		aria-expanded={open}
		aria-describedby={id}
		on:click={() => (pinned = !pinned)}><CircleHelp class="h-4 w-4" aria-hidden="true" /></button
	>
	<div
		bind:this={panel}
		{id}
		hidden={!open}
		data-testid="help"
		class="absolute left-1/2 z-50 w-max max-w-72 {above ? 'bottom-full' : 'top-full'}"
		style="transform:translateX(calc(-50% + {shift}px))"
	>
		<div class="space-y-2 rounded-lg border bg-popover p-3 text-left text-popover-foreground shadow-lg">
			{#each said as note (note)}<p>{note}</p>{/each}
			<slot />
		</div>
	</div>
</div>
{/if}
