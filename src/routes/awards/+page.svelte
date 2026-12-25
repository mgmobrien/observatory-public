<script lang="ts">
	import { monthName } from '$lib/awards';
	import AwardMonth from '$lib/components/observatory/Awards/AwardMonth.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';

	export let data;
</script>

<PageMeta
	title="Most downloaded Obsidian plugins of the month | Observatory"
	description="The most downloaded Obsidian plugin of {monthName(data.month)} in each of {data.awards.length} categories and subcategories, with a badge for its maker."
	path="/awards"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		The most downloaded plugins of {monthName(data.month)}
	</h1>
	<AwardMonth {data} />
</div>
