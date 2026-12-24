<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { people } from '$lib/loadouts/people';
	import ChangeCard from '$lib/loadouts/ChangeCard.svelte';

	const changes = people
		.flatMap((person) =>
			person.changes.map((change) => ({ person, change, source: person.sources[change.source] }))
		)
		.sort((a, b) => (b.source.date ?? '').localeCompare(a.source.date ?? ''));
</script>

<PageMeta
	title="Obsidian loadouts: what people use and why | Observatory"
	description="What people use with Obsidian, what they switched from, and the reasons they gave, with a link to each source."
	path="/loadouts"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-bold tracking-tight">Loadouts</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		What people use with Obsidian, what they switched from, and why. We wrote these from their public
		posts, and each line links to its source.
	</p>

	<h2 class="mt-10 text-xl font-semibold">Recent changes</h2>
	<div class="mt-4 grid gap-4 md:grid-cols-2">
		{#each changes as { person, change, source }}
			<ChangeCard {change} {person} {source} />
		{/each}
	</div>

	<h2 class="mt-12 text-xl font-semibold">People</h2>
	<ul class="pane mt-4 divide-y">
		{#each people as person}
			<li class="p-5">
				<a class="text-link font-semibold" href="/loadouts/{person.id}">{person.name}</a>
				<p class="mt-1 text-sm text-muted-foreground">{person.summary}</p>
			</li>
		{/each}
	</ul>
</div>
