<script lang="ts" context="module">
	export const SHAPES = {
		tick: 'h-3.5 w-[3px] rounded-full',
		line: 'h-1 w-4 rounded-full',
		bar: 'h-3 w-2.5 rounded-sm',
		dot: 'h-3 w-3 rounded-full'
	};
</script>

<script lang="ts">
	// Shows or hides one series of a chart. ChartKey.svelte uses it with the name. Without the name it
	// stands beside a link in a list, so that the name can still lead to the plugin.
	export let label: string;
	export let shape: keyof typeof SHAPES;
	export let tone: string;
	export let shown: boolean;
	export let named = false;
</script>

<button
	type="button"
	class="relative z-10 flex min-h-10 min-w-0 max-w-full items-center gap-2 rounded-md px-1.5 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 {$$props.class ??
		''}"
	aria-pressed={shown}
	aria-label={named ? undefined : label}
	title="{shown ? 'Hide' : 'Show'} {label}"
	on:click
>
	<span
		class="shrink-0 {SHAPES[shape]} {shown ? tone : 'bg-muted-foreground/40'}"
		aria-hidden="true"
	></span>
	{#if named}
		<span class="truncate {shown ? '' : 'text-muted-foreground line-through'}">{label}</span>
	{/if}
</button>
