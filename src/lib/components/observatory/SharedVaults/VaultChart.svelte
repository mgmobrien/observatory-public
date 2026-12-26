<script lang="ts">
	// Which of the most common plugins are turned on in which vault: a row for each plugin and a
	// column for each vault, grouped by what the vaults are for. A click on a plugin's name picks it.
	import { goto } from '$app/navigation';
	import { placeTip, pointing, speak, tip, type Place } from '$lib/downloads/pointing';
	import { USES, vaultPath, type VaultsPageData, type VaultUse } from '$lib/shared-vaults';

	export let vaults: VaultsPageData['vaults'];
	export let plugins: VaultsPageData['plugins'];
	/** Places in `plugins` */
	export let picked: number[];
	export let use: VaultUse | '';
	export let toggle: (plugin: number) => void;
	/** More columns than this would be too thin to see, so the ones with the most stars go in, and a few for every use */
	export let most: number;

	const ROWS = 24;
	/** In pixels. The class h-6 below says the same. */
	const ROW_HEIGHT = 24;
	/** Uses with names short enough for a narrow group */
	const SHORT: Partial<Record<VaultUse, string>> = {
		start: 'Start',
		life: 'Life',
		games: 'Games',
		publish: 'Publish',
		writing: 'Write',
		agents: 'AI',
		security: 'Security',
		learn: 'Learn'
	};

	function pick(from: typeof vaults) {
		if (from.length <= most) return from;
		const byStars = [...from].sort((a, b) => b.stars - a.stars);
		// Enough of each that its name fits above it
		const few = Math.floor(most / 15);
		const sure = Object.keys(USES).flatMap((id) => byStars.filter((vault) => vault.use === id).slice(0, few));
		const chosen = new Set([...new Set([...sure, ...byStars])].slice(0, most));
		return from.filter((vault) => chosen.has(vault));
	}
	$: ofUse = use ? vaults.filter((vault) => vault.use === use) : vaults;
	$: shown = pick(ofUse);
	$: rows = plugins.slice(0, ROWS);
	/** A column is one wide, and so is the gap between two groups */
	$: groups = shown.reduce<Array<{ use: VaultUse; at: number }>>((list, vault, i) => {
		if (list.at(-1)?.use !== vault.use) list.push({ use: vault.use, at: i + list.length });
		return list;
	}, []);
	$: width = shown.length + groups.length - 1;
	$: columns = shown.map((vault, i) => ({
		vault,
		x: i + groups.findIndex((group) => group.use === vault.use) + 0.5,
		runs: new Set(vault.runs),
		fits: picked.every((plugin) => vault.runs.includes(plugin))
	}));

	/** Lines without length and with round ends, which stay round however the chart is stretched */
	const dots = (list: typeof columns, on: boolean) =>
		list
			.map(({ x, runs }) => rows.map((_, row) => (runs.has(row) === on ? `M${x} ${row + 0.5}h.001` : '')).join(''))
			.join('');
	$: fitting = columns.filter(({ fits }) => fits);
	$: others = columns.filter(({ fits }) => !fits);

	let node: HTMLElement;
	let index: number | null = null;
	let row = 0;

	function show(byKey = false) {
		if (index === null) return tip.set(null);
		const { vault, x, runs } = columns[index];
		const text = {
			value: vault.name,
			note: byKey
				? `${USES[vault.use]}, ${vault.plugins} plugins`
				: `${rows[row].name} is ${runs.has(row) ? 'on' : 'not on'} · ${USES[vault.use]}, ${vault.plugins} plugins`,
			hint: 'Open this vault'
		};
		placeTip(node, x / width, text);
		tip.update((now) => now && { ...now, top: now.top + (byKey ? 0 : row * ROW_HEIGHT) });
		if (byKey) speak(text);
	}
	function follow({ y }: Place) {
		const next = Math.max(0, Math.min(rows.length - 1, Math.floor(y / ROW_HEIGHT)));
		if (next === row) return;
		row = next;
		show();
	}
</script>

<p class="mb-3 flex items-baseline gap-2 text-sm text-muted-foreground">
	<span class="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true"></span>
	<span>
		The plugin is turned on in that vault, and each column is one {shown.length < ofUse.length
			? `of ${shown.length} vaults with many stars on GitHub`
			: 'vault'}{shown.length < vaults.length ? `, while the numbers count all ${vaults.length}` : ''}. Pick plugins to find the vaults that run them all.
	</span>
</p>
<div class="grid grid-cols-[6.75rem_minmax(0,1fr)_1.5rem] gap-x-2 sm:grid-cols-[12rem_minmax(0,1fr)_2rem] sm:gap-x-3" data-testid="vault-chart">
	<div class="relative col-start-2 hidden h-6 text-xs text-muted-foreground lg:block" aria-hidden="true">
		{#each groups as { use, at } (use)}
			<span class="absolute whitespace-nowrap" style="left:{(at / width) * 100}%">{SHORT[use] ?? USES[use]}</span>
		{/each}
	</div>
	<div class="col-start-1 row-start-2">
		{#each rows as { id, name }, i (id)}
			<button
				type="button"
				class="block h-6 w-full truncate rounded text-left text-[13px] leading-6 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:text-sm {picked.includes(i)
					? 'font-semibold text-emerald-700 dark:text-emerald-400'
					: index !== null && row === i
						? 'font-medium'
						: ''}"
				aria-pressed={picked.includes(i)}
				title={name}
				on:click={() => toggle(i)}>{name}</button
			>
		{/each}
	</div>
	<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
	<div
		class="col-start-2 row-start-2 cursor-pointer touch-manipulation rounded-md outline-none [container-type:inline-size] focus-visible:ring-2 focus-visible:ring-ring"
		style="height:{rows.length * ROW_HEIGHT}px"
		role="img"
		tabindex="0"
		aria-label="Which of the {rows.length} most common plugins are turned on in {shown.length} vaults. Use the arrow keys to read the vaults one by one."
		bind:this={node}
		use:pointing={{
			at: columns.map(({ x }) => x / width),
			index,
			follow,
			read: (next, byKey) => {
				index = next;
				show(byKey);
			},
			choose: (next) => goto(vaultPath(columns[next].vault.id))
		}}
	>
		<svg
			viewBox="0 0 {width} {rows.length}"
			preserveAspectRatio="none"
			class="block h-full w-full overflow-visible"
			style="--dot:min(11px, calc(100cqw / {width} * 0.86))"
			fill="none"
			stroke-linecap="round"
			aria-hidden="true"
		>
			{#if index !== null}
				<rect x={columns[index].x - 0.5} width="1" height={rows.length} class="fill-foreground/10" />
			{/if}
			{#each [{ list: fitting, strength: 1 }, { list: others, strength: 0.2 }] as { list, strength }}
				<g opacity={strength}>
					<path d={dots(list, false)} class="off stroke-muted-foreground/40" vector-effect="non-scaling-stroke" />
					<path
						d={dots(list, true)}
						class="on stroke-emerald-600 dark:stroke-emerald-400"
						vector-effect="non-scaling-stroke"
					/>
				</g>
			{/each}
		</svg>
	</div>
	<div class="col-start-3 row-start-2 text-right text-xs tabular-nums text-muted-foreground">
		{#each rows as { id, count } (id)}
			<span class="block h-6 leading-6">{count}<span class="sr-only"> vaults</span></span>
		{/each}
	</div>
</div>

<style>
	.on {
		stroke-width: var(--dot);
	}
	.off {
		stroke-width: max(1px, calc(var(--dot) * 0.24));
	}
</style>
