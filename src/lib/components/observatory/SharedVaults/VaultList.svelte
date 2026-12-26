<script lang="ts">
	import X from 'lucide-svelte/icons/x';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { USES, type VaultsPageData, type VaultUse } from '$lib/shared-vaults';
	import VaultChart from './VaultChart.svelte';
	import VaultLink from './VaultLink.svelte';

	export let data: VaultsPageData;

	/** Vaults that show before "Show all" */
	const SHOWN = 12;

	let picked: number[] = [];
	let use: VaultUse | '' = '';
	let all = false;
	let typed = '';

	$: ({ vaults, plugins } = data);
	$: uses = [
		{ value: '' as VaultUse | '', label: 'All uses' },
		...(Object.keys(USES) as VaultUse[])
			.filter((id) => vaults.some((vault) => vault.use === id))
			.map((id) => ({ value: id as VaultUse | '', label: USES[id] }))
	];
	$: found = vaults
		.filter((vault) => (!use || vault.use === use) && picked.every((plugin) => vault.runs.includes(plugin)))
		.sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
	$: names = picked.map((plugin) => plugins[plugin].name);
	$: running = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
	$: said = `${found.length || 'No'} ${found.length === 1 ? 'vault' : 'vaults'}${use ? ` for ${USES[use].replace(/^[A-Z](?![A-Z])/, (letter) => letter.toLowerCase())}` : ''}${
		running ? ` ${found.length === 1 ? 'runs' : 'run'} ${running}` : ''
	}`;

	const toggle = (plugin: number) =>
		(picked = picked.includes(plugin) ? picked.filter((other) => other !== plugin) : [...picked, plugin]);

	function add() {
		const wanted = typed.trim().toLowerCase();
		const plugin = plugins.findIndex(({ id, name }) => name.toLowerCase() === wanted || id === wanted);
		if (plugin < 0) return;
		if (!picked.includes(plugin)) toggle(plugin);
		typed = '';
	}
</script>

<!-- Drawn twice, because a phone has room for fewer vaults. CSS shows one of them. -->
<div class="hidden sm:block"><VaultChart {vaults} {plugins} {picked} {use} {toggle} most={90} /></div>
<div class="sm:hidden"><VaultChart {vaults} {plugins} {picked} {use} {toggle} most={32} /></div>

<div class="mt-6 flex flex-wrap items-center gap-x-10 gap-y-4">
	<SegmentedControl label="What the vault is for" options={uses} bind:value={use} />
	<form class="flex flex-wrap items-center gap-3 text-sm" on:submit|preventDefault={add}>
		<label for="add-plugin">Add any plugin</label>
		<input
			id="add-plugin"
			class="h-11 w-56 rounded-md border bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
			list="vault-plugins"
			placeholder="Zotero Integration"
			autocomplete="off"
			bind:value={typed}
			on:input={add}
		/>
		<datalist id="vault-plugins">{#each plugins as { id, name } (id)}<option value={name}></option>{/each}</datalist>
	</form>
</div>

<div class="mt-8" data-testid="vault-list">
	<h2 class="text-xl font-semibold" aria-live="polite">{said}</h2>
	{#if picked.length}
		<p class="mt-1 flex flex-wrap gap-x-6">
			{#each picked as plugin (plugin)}
				<button type="button" class="link-button" aria-label="Remove {plugins[plugin].name}" on:click={() => toggle(plugin)}
					>{plugins[plugin].name}<X class="h-4 w-4" aria-hidden="true" /></button
				>
			{/each}
		</p>
	{/if}
	<ul class="mt-4 grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
		{#each all ? found : found.slice(0, SHOWN) as vault (vault.id)}<VaultLink {vault} />{/each}
	</ul>
	{#if !all && found.length > SHOWN}
		<button type="button" class="link-button" on:click={() => (all = true)}>Show all {found.length} vaults</button>
	{/if}
</div>
