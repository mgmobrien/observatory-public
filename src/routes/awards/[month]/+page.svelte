<script lang="ts">
	import { monthName } from '$lib/awards';
	import AwardMonth from '$lib/components/observatory/Awards/AwardMonth.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';

	export let data;
	$: month = monthName(data.month);
</script>

<PageMeta
	title="Most downloaded Obsidian plugins, {month} | Observatory"
	description="The most downloaded Obsidian plugin of {month} in each of {data.awards.length} categories and subcategories."
	path="/awards/{data.month}"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		The most downloaded plugins of {month}
	</h1>
	<AwardMonth {data} />
</div>
