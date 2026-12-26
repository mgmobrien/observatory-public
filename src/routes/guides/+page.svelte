<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { guides } from '$lib/guides/guides';

	const groups = [
		{ title: 'Choosing a plugin', guides: guides.filter((guide) => !guide.explains) },
		{ title: 'Understanding the numbers', guides: guides.filter((guide) => guide.explains) }
	];
</script>

<PageMeta
	title="Guides to choosing Obsidian plugins | Observatory"
	description="Guides that compare the real options for one job in Obsidian, say what we would start with and how sure we are, and link to every source."
	path="/guides"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-bold tracking-tight">Guides</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		Most guides compare the ways to do one job in Obsidian, say which we would start with and how
		sure we are, and link to their sources. Where we tried a plugin ourselves, the guide says so. We also explain
		<a class="text-link" href="/how-we-make-this">how we make this</a>.
	</p>

	{#each groups as group}
		<h2 class="mt-10 text-xl font-semibold">{group.title}</h2>
		<ul class="mt-4 grid gap-x-12 md:grid-cols-2">
			{#each group.guides as guide}
				<li class="link-card py-6">
					<a class="cover-link text-link text-xl font-semibold" href="/guides/{guide.slug}"
						>{guide.title}</a
					>
					<p class="mt-2">{guide.answer}</p>
					<p class="mt-3 text-sm text-muted-foreground">Checked {guide.checked}</p>
				</li>
			{/each}
		</ul>
	{/each}
</div>
