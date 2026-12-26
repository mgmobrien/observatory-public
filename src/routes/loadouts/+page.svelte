<script lang="ts">
	import VaultList from '$lib/components/observatory/SharedVaults/VaultList.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { people } from '$lib/loadouts/people';
	import ChangeCard from '$lib/loadouts/ChangeCard.svelte';
	import CopyMessage from '$lib/components/site/CopyMessage.svelte';
	import { ADD_VAULT } from '$lib/shared-vaults';
	import { ASK_AGENT, LOADOUT_FORM, loadoutPath } from '$lib/visitor-loadouts';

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
		<a class="link-button" href="#add">Show how you work</a>
		<a class="link-button" href="#people">What people use, and why</a>
	</p>

	<VaultList data={data.shared} />

	<section id="add" class="mt-14" aria-labelledby="add-title">
		<h2 id="add-title" class="text-2xl font-bold tracking-tight">Work with the garage door up</h2>
		<p class="mt-2 max-w-3xl text-lg leading-relaxed">
			Show people how you use Obsidian, and someone will learn from it.
			<a class="text-link" href="https://notes.andymatuschak.org/Work_with_the_garage_door_up">Andy Matuschak’s note</a>
			says more about working this way.
		</p>
		<div class="mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-2">
			<div>
				<h3 class="text-xl font-semibold">Have your agent write it</h3>
				<p class="mt-2 leading-relaxed">
					It sends the plugins you have turned on and why you use them, which go on a public page under your GitHub name.
					Your notes stay private.
				</p>
				<CopyMessage message={ASK_AGENT} main />
				<a class="link-button ml-4" href={LOADOUT_FORM} rel="nofollow">Fill in the form yourself</a>
			</div>
			<div>
				<h3 class="text-xl font-semibold">Share your whole vault</h3>
				<p class="mt-2 leading-relaxed">
					If your vault is on GitHub for others to use, send us four lines about it. We read the plugins from the vault
					itself, so your page follows when you change them.
				</p>
				<a class="link-button mt-2" href={ADD_VAULT} rel="nofollow">Add your vault on GitHub</a>
			</div>
		</div>
	</section>

	<section id="people" class="mt-16" aria-labelledby="people-title">
		<h2 id="people-title" class="text-2xl font-bold tracking-tight">What people use, and why</h2>
		{#if data.loadouts.length}
			<p class="mt-2 max-w-3xl text-muted-foreground">These people or their agents told us what they have turned on, and why.</p>
			<ul class="mt-4 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3" data-testid="visitor-loadouts">
				{#each data.loadouts as { who, ours, purpose, plugins, reasons } (who)}
					<li class="link-card">
						<a class="text-link cover-link font-semibold" href={loadoutPath(who)}>{who}</a>
						{#if purpose}<p class="mt-1 break-words text-[15px] leading-relaxed" dir="auto">“{purpose}”</p>{/if}
						<p class="mt-1 text-sm text-muted-foreground">
							{plugins === 1 ? '1 plugin' : `${plugins} plugins`}{reasons ? `, ${reasons} with a reason` : ''}{ours ? ' · works at System 3' : ''}
						</p>
					</li>
				{/each}
			</ul>
			<h3 class="mt-10 text-xl font-semibold">From public posts</h3>
		{/if}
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
