<script lang="ts">
	import { vaultPath, type VaultCard } from '$lib/shared-vaults';
	import { monthYear } from './dates';

	export let vault: VaultCard;
	/** Shown in place of what it is for and when it changed */
	export let note = '';
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: names and descriptions can come from strangers. -->
<li class="link-card">
	<h3 class="font-semibold"><a class="text-link cover-link" href={vaultPath(vault.id)}>{vault.name}</a></h3>
	{#if note}
		<p class="mt-1 text-sm text-muted-foreground">{note}</p>
	{:else}
		<p class="mt-1 text-pretty text-[15px] leading-relaxed">{vault.about}</p>
		<p class="mt-1 text-sm text-muted-foreground">
			{vault.plugins === 1 ? '1 plugin' : `${vault.plugins} plugins`} · by {vault.owner} · last changed {monthYear(vault.changed)}
		</p>
	{/if}
</li>
