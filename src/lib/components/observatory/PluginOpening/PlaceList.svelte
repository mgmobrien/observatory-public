<script lang="ts">
	// The plugins just above and below this one in a ranking, each a link
	import { formatCount } from '$lib/downloads/axis';
	import { tipFor } from '$lib/downloads/pointing';
	import type { Place } from '$lib/places';

	export let places: Place[];
	/** The plugin whose page this is */
	export let id: string;
	export let label: string;
	/** What the numbers count, such as "downloads this week" */
	export let unit: string;
	/** Other plugins with the same number, which the list leaves out */
	export let tied: number;

	$: own = places.find((place) => place.id === id);

	function compare({ value, name }: Place, own: Place | undefined): string {
		if (!own || own.name === name) return '';
		const gap = value - own.value;
		if (gap === 0) return `As many as ${own.name}`;
		return `${formatCount(Math.abs(gap))} ${gap > 0 ? 'more' : 'fewer'} than ${own.name}`;
	}
</script>

<ol class="mt-3 text-sm" aria-label={label}>
	{#each places as place (place.id)}
		<li
			class="relative flex gap-2 rounded-sm px-1.5 py-1 {place.id === id
				? 'bg-emerald-600/20 font-semibold dark:bg-emerald-500/25'
				: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40'}"
			use:tipFor={{
				place: 'below',
				value: `${formatCount(place.value)} ${unit}`,
				note: compare(place, own),
				hint: place.id === id ? undefined : `Open ${place.name}`
			}}
		>
			<span class="shrink-0 tabular-nums text-muted-foreground">{formatCount(place.rank)}</span>
			{#if place.id === id}
				<span class="min-w-0 flex-1 truncate" aria-current="true">{place.name}</span>
			{:else}
				<a
					href="/plugins/{place.id}"
					class="text-link min-w-0 flex-1 truncate after:absolute after:inset-0">{place.name}</a
				>
			{/if}
			<span class="shrink-0 tabular-nums">{formatCount(place.value)}</span>
		</li>
	{/each}
</ol>
{#if tied && own}
	<p class="mt-1 text-xs text-muted-foreground">
		{formatCount(tied)} other {tied === 1 ? 'plugin has' : 'plugins have'} {formatCount(own.value)} too.
	</p>
{/if}
