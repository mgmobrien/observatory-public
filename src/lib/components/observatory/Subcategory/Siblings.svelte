<script lang="ts">
	// The other subcategories, each with a small version of the chart that opens its page
	import SiblingCard from './SiblingCard.svelte';
	import type { SubcategoryCard } from '$lib/subcategory-page';

	export let cards: SubcategoryCard[];
	export let categoryId: string;
	export let dataDate: string;
</script>

<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
	{#each cards as card (card.id)}
		<li class="link-card flex flex-col overflow-hidden">
			<SiblingCard {card} {categoryId} {dataDate} />
		</li>
	{/each}
</ul>
