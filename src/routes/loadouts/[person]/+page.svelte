<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { sourceDate } from '$lib/loadouts/people';
	import ChangeCard from '$lib/loadouts/ChangeCard.svelte';

	export let data;
	$: person = data.person;
</script>

<PageMeta
	title="{person.name}’s Obsidian loadout | Observatory"
	description="What {person.name} uses with Obsidian and why, from their public posts."
	path="/loadouts/{person.id}"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-bold tracking-tight">{person.name}</h1>
	<p class="mt-2 max-w-2xl text-lg text-muted-foreground">{person.summary}</p>
	<p class="mt-3 max-w-2xl text-sm">
		<span class="mr-1 rounded border px-1.5 py-0.5 text-xs font-medium">Unclaimed</span>
		We wrote this from {person.name}’s public posts. {person.name} hasn’t reviewed it.
	</p>
	{#if person.disclosure}<p class="mt-2 max-w-2xl text-sm text-muted-foreground">{person.disclosure}</p>{/if}

	{#if person.changes.length}
		<h2 class="mt-10 text-xl font-semibold">What changed</h2>
		<div class="mt-4 grid gap-4 md:grid-cols-2">
			{#each person.changes as change}
				<ChangeCard {change} source={person.sources[change.source]} />
			{/each}
		</div>
	{/if}

	<h2 class="mt-10 text-xl font-semibold">What {person.name} uses</h2>
	<dl class="mt-4 divide-y">
		{#each person.uses as use}
			<div class="grid gap-1 py-5 md:grid-cols-[14rem_1fr] md:gap-6">
				<dt class="text-sm text-muted-foreground">{use.job}</dt>
				<dd>
					<p class="font-semibold">
						{#if use.plugin}<a class="underline underline-offset-4" href="/plugins/{use.plugin}">{use.tool}</a>{:else}{use.tool}{/if}
						{#if use.maker}<span class="text-sm font-normal text-muted-foreground">(made by <MakerName name={person.name} maker={person.maker} />)</span>{/if}
						{#if use.suggested}<span class="ml-1 rounded border px-1.5 py-0.5 text-xs font-normal">Suggested, but doesn’t say they use it</span>{/if}
					</p>
					<p class="mt-1 text-sm">{use.reason ?? 'No reason given.'}</p>
					<p class="mt-1 text-xs text-muted-foreground">
						Source: <a class="underline underline-offset-4" href={person.sources[use.source].url}>{sourceDate(person.sources[use.source])}</a>
					</p>
				</dd>
			</div>
		{/each}
	</dl>

	<h2 class="mt-10 text-xl font-semibold">Sources</h2>
	<ul class="mt-3 space-y-1 text-sm">
		{#each person.sources as source}
			<li><a class="underline underline-offset-4" href={source.url}>{source.title}</a> ({sourceDate(source)})</li>
		{/each}
	</ul>

	<p class="mt-10 max-w-2xl border-t pt-5 text-sm">
		<strong>Is this you?</strong> You can claim this page, correct it or have it removed.
		<a class="underline underline-offset-4" href="https://system3.md/contact">Tell us</a> to do any of these.
	</p>
</div>
