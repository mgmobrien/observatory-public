<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	export let data;

	$: ({ category, plugins } = data);
	$: title = `All ${category.name} plugins for Obsidian | Observatory`;
	$: description = `All ${plugins.length.toLocaleString('en-US')} Obsidian plugins in ${category.name}, with authors and total downloads, most downloaded first.`;
	$: url = `https://observatory.md/categories/${category.id}/all`;
</script>

<PageMeta {title} {description} path={new URL(url).pathname} />

<div class="container pb-6 pt-8">
	<h1 class="mb-2 text-3xl font-bold tracking-tight">All {category.name} plugins</h1>
	<p class="mb-6 text-muted-foreground">
		{plugins.length.toLocaleString('en-US')} plugins, most downloaded first, and
		<a href="/categories/{category.id}" class="underline hover:text-foreground"
			>the trends for this category</a
		>
	</p>
	<ol class="space-y-1 text-sm">
		{#each plugins as p}
			<li>
				<a href="/plugins/{p.id}" class="font-medium hover:underline">{p.name}</a> by <MakerName name={p.author} maker={p.maker} />, {p.downloads.toLocaleString(
					'en-US'
				)} downloads
			</li>
		{/each}
	</ol>
</div>
