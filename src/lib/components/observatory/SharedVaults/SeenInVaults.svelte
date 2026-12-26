<script lang="ts">
	import { vaultPath, type SeenInVaults } from '$lib/shared-vaults';
	import VaultLink from './VaultLink.svelte';

	export let name: string;
	export let seen: SeenInVaults;

	$: left = seen.count - seen.said.length - seen.others.length;
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: the words come from strangers' text. -->
<section id="vaults" aria-labelledby="vaults-title" data-testid="seen-in-vaults">
	<h2 id="vaults-title" class="text-2xl font-semibold tracking-tight">
		{seen.count === 1 ? 'A vault that runs' : 'Vaults that run'} {name}
	</h2>
	<p class="mt-2 max-w-3xl leading-relaxed">
		{name} is turned on in {seen.count} of the {seen.total} vaults that people shared for others to use, and you can
		look inside each one.
	</p>
	{#if seen.said.length}
		<h3 class="mt-5 text-sm font-semibold">What the makers of these vaults say it is for</h3>
		<ul class="mt-2 space-y-2 break-words leading-relaxed">
			{#each seen.said as { vault, why } (vault.id)}
				<li>
					<a class="text-link font-medium" href={vaultPath(vault.id)}>{vault.name}</a>
					<span dir="auto">“{why}”</span>
				</li>
			{/each}
		</ul>
	{/if}
	{#if seen.others.length}
		<ul class="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
			{#each seen.others as vault (vault.id)}<VaultLink {vault} />{/each}
		</ul>
	{/if}
	<a class="link-button mt-1" href="/loadouts">{left > 0 ? `See all ${seen.total} shared vaults` : 'See the other shared vaults'}</a>
</section>
