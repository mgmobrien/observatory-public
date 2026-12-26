<script lang="ts">
	// The plugins just above and below this one, in its category and among all of them
	import { ordinal, type PluginOpening } from '$lib/plugin-opening';
	import { formatCount } from '$lib/downloads/axis';
	import PlaceList from './PlaceList.svelte';

	export let plugin: { id: string; name: string };
	export let opening: PluginOpening;

	$: ({ category, total } = opening);
	/** Where the plugin stands when the full list is sorted by total downloads, 50 on a page */
	$: rankPage = total.rank ? Math.ceil(total.rank / 50) : 1;
</script>

{#if category || total.rank}
	<section aria-labelledby="rankings-title" data-testid="plugin-rankings">
		<h2 id="rankings-title" class="text-2xl font-semibold tracking-tight">Where {plugin.name} ranks</h2>
		<div class="mt-4 grid gap-x-14 gap-y-8 sm:grid-cols-2">
			{#if category}
				<div>
					<p class="text-sm text-muted-foreground">
						{ordinal(category.rank)} of {formatCount(category.of)} in
						<a href="/categories/{category.id}" class="text-link">{category.name}</a> this week
					</p>
					<PlaceList
						places={category.around}
						tied={category.tied}
						id={plugin.id}
						unit="downloads this week"
						label="Plugins next to {plugin.name} in {category.name}"
					/>
				</div>
			{/if}
			{#if total.rank}
				<div>
					<p class="text-sm text-muted-foreground">
						{ordinal(total.rank)} of
						<a class="text-link" href="/plugins?sort=downloads&page={rankPage}">all {formatCount(total.of)} plugins</a>
						by total downloads
					</p>
					<PlaceList
						places={total.around}
						tied={total.tied}
						id={plugin.id}
						unit="downloads in total"
						label="Plugins next to {plugin.name} by total downloads"
					/>
					{#if total.moved}<p class="mt-1 text-xs text-muted-foreground">{total.moved}</p>{/if}
				</div>
			{/if}
		</div>
	</section>
{/if}
