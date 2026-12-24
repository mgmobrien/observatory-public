<script lang="ts" context="module">
	export interface KeyItem {
		/** Also names what is hidden */
		id: string;
		label: string;
		/** Drawn like the mark it explains */
		shape: 'tick' | 'line' | 'bar' | 'dot';
		/** The classes of the mark's color */
		tone: string;
		/** For what can't be hidden, such as the meaning of a shade. It explains and does nothing else. */
		fixed?: boolean;
	}

	/** The hidden ids after one of them was clicked */
	export function toggled(hidden: Set<string>, id: string): Set<string> {
		const next = new Set(hidden);
		if (!next.delete(id)) next.add(id);
		return next;
	}
</script>

<script lang="ts">
	// What the marks of a chart mean, with a sample of each. A click or a tap on an item shows or
	// hides its marks. Put it directly above the chart, so that it is on the screen together with
	// the marks, also on a phone. Bind `hidden`, leave those ids out of the chart, and work out the
	// scale from the ones that are left.
	import KeyToggle, { SHAPES } from './KeyToggle.svelte';

	export let items: KeyItem[];
	export let hidden: Set<string> = new Set();
</script>

<ul class="-mx-1.5 flex flex-wrap items-center gap-x-1 text-sm {$$props.class ?? ''}" data-testid="chart-key">
	{#each items as { id, label, shape, tone, fixed } (id)}
		<li class="min-w-0 max-w-full">
			{#if fixed}
				<span class="flex min-h-10 items-center gap-2 px-1.5 sm:min-h-8">
					<span class="shrink-0 {SHAPES[shape]} {tone}" aria-hidden="true"></span>
					{label}
				</span>
			{:else}
				<KeyToggle
					{label}
					{shape}
					{tone}
					named
					shown={!hidden.has(id)}
					on:click={() => (hidden = toggled(hidden, id))}
				/>
			{/if}
		</li>
	{/each}
</ul>
