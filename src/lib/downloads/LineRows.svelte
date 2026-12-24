<script lang="ts">
	// The lines of a chart in the box beside the pointer. The one pointed at stands out.
	import type { LineRow } from './pointing';

	export let rows: LineRow[];
	/** The id of the line pointed at, or its name where the rows have no ids */
	export let pointed: string | null = null;
</script>

<!-- The marks of importance are for articles, which give their own lists other margins -->
<ul class="!mb-0 !mt-1 flex list-none flex-col gap-0.5 !p-0">
	{#each rows as { id, fill, name, value } (id ?? name)}
		{@const isPointed = pointed === (id ?? name)}
		<li
			class="!-mx-1.5 !my-0 flex items-center gap-2 rounded px-1.5 py-px {isPointed
				? 'bg-background text-foreground'
				: pointed
					? 'opacity-60'
					: ''}"
			data-pointed={isPointed ? '' : undefined}
		>
			<span class="w-3 shrink-0 rounded-full {isPointed ? 'h-1.5' : 'h-0.5'} {fill}"></span>
			<span class="font-semibold tabular-nums">{value}</span>
			<span class="truncate">{name}</span>
		</li>
	{/each}
</ul>
