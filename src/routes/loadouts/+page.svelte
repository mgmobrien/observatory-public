<script lang="ts">
	import VaultList from '$lib/components/observatory/SharedVaults/VaultList.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { people } from '$lib/loadouts/people';
	import ChangeCard from '$lib/loadouts/ChangeCard.svelte';
	import { ADD_VAULT } from '$lib/shared-vaults';

	export let data;

	const changes = people
		.flatMap((person) =>
			person.changes.map((change) => ({ person, change, source: person.sources[change.source] }))
		)
		.sort((a, b) => (b.source.date ?? '').localeCompare(a.source.date ?? ''));
</script>

<PageMeta
	title="See inside {data.shared.vaults.length} Obsidian vaults: plugins, templates and setups | Observatory"
	preview="See inside {data.shared.vaults.length} Obsidian vaults"
	description="Obsidian vaults that people put on GitHub for others to use, with the plugins each one turns on, and what known people use and why."
	path="/loadouts"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">See inside {data.shared.vaults.length} Obsidian vaults</h1>
	<p class="mt-2 max-w-3xl text-muted-foreground">
		People put these vaults on GitHub for others to use, so you can see which plugins each one turns on and download the
		whole thing.
	</p>
	<p class="mb-6 mt-1 flex flex-wrap gap-x-6">
		<a class="link-button" href="#add">Add your vault</a>
		<a class="link-button" href="#people">What people use, and why</a>
	</p>

	<VaultList data={data.shared} />

	<section id="add" class="mt-14" aria-labelledby="add-title">
		<h2 id="add-title" class="text-xl font-semibold">Add your vault</h2>
		<p class="mt-2 max-w-3xl leading-relaxed">
			The button opens a new file on GitHub with four lines to fill in: where your vault is, what it is for, its name and
			one sentence about it. When you send it as a pull request and we take it in, we read the plugins from the vault
			itself, so your page follows when you change them.
		</p>
		<div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
			<a class="link-button link-button-main" href={ADD_VAULT} rel="nofollow">Add your vault on GitHub</a>
			<a class="link-button" href="/loadouts.md">Instructions for your agent</a>
		</div>
	</section>

	<section id="people" class="mt-16" aria-labelledby="people-title">
		<h2 id="people-title" class="text-2xl font-bold tracking-tight">What people use, and why</h2>
		<p class="mt-2 max-w-3xl text-muted-foreground">
			A vault says what is turned on, while these people also said why, and what they switched from. We wrote these pages
			from their public posts, and each line links to its source.
		</p>
		<ul class="mt-4 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
			{#each people as person}
				<li class="link-card">
					<a class="text-link cover-link font-semibold" href="/loadouts/{person.id}">{person.name}</a>
					<p class="mt-1 text-sm text-muted-foreground">{person.summary}</p>
				</li>
			{/each}
		</ul>

		<h3 class="mt-10 text-xl font-semibold">Recent changes</h3>
		<div class="mt-4 grid gap-4 md:grid-cols-2">
			{#each changes as { person, change, source }}
				<ChangeCard {change} {person} {source} />
			{/each}
		</div>
	</section>
</div>
