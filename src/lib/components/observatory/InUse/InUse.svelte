<script lang="ts">
	// Plugins by downloads on the left and by use in public vaults on the right, with a line from one
	// place to the other. The order on the right follows how recently the vaults were changed.
	import { cubicInOut } from 'svelte/easing';
	import { onMount } from 'svelte';
	import { tweened } from 'svelte/motion';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import { tipFor } from '$lib/downloads/pointing';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import {
		SHIFTS,
		USE_RANGE,
		USE_RANGES,
		USE_TITLE,
		describeUse,
		downloadsText,
		placesByUse,
		shareText,
		shiftOf,
		type InUse,
		type UsedPlugin
	} from '$lib/in-use';
	import { askedOf, pickFrom } from '$lib/share';

	export let data: InUse;

	const TONES = {
		higher: { stroke: 'stroke-emerald-600 dark:stroke-emerald-500', fill: 'bg-emerald-600 dark:bg-emerald-500' },
		lower: { stroke: 'stroke-orange-500', fill: 'bg-orange-500' },
		same: { stroke: 'stroke-zinc-500 dark:stroke-zinc-400', fill: 'bg-zinc-500 dark:bg-zinc-400' }
	};
	const ROW = 34;

	let range = USE_RANGE;
	let lit: string | null = null;
	let isStill = true;

	$: ({ plugins } = data);
	$: places = placesByUse(plugins, range);
	/** Where each plugin stands on the right while the order changes */
	const moving = tweened(placesByUse(data.plugins, USE_RANGE), { duration: 700, easing: cubicInOut });
	$: moving.set(places, isStill ? { duration: 0 } : {});
	/** By use, so that the names are read out and reached with the keyboard in the order they are seen */
	$: byUse = plugins.map((plugin, i) => ({ plugin, i })).sort((a, b) => places[a.i] - places[b.i]);

	onMount(() => {
		range = pickFrom(USE_RANGES, askedOf('use')?.period) ?? range;
		// A link that asks for another order opens with it, and only a click makes it move
		requestAnimationFrame(() => (isStill = matchMedia('(prefers-reduced-motion: reduce)').matches));
	});

	const middle = (place: number) => (place + 0.5) * ROW;
	const line = (from: number, to: number) =>
		`M0 ${middle(from)}C45 ${middle(from)} 55 ${middle(to)} 100 ${middle(to)}`;
	$: tipOf = ({ name, downloads, vaults }: UsedPlugin) => ({
		value: name,
		note: `Turned on in ${formatCount(vaults[range])} of ${formatCount(data.vaults[range])} vaults, and downloaded ${formatCount(downloads)} times in the last year`
	});
	const faded = (id: string, lit: string | null) => (lit && lit !== id ? 'opacity-30' : '');
	const link = 'truncate font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring';
</script>

<section aria-labelledby="use-title" class="page-part scroll-mt-4">
	<div class="flex items-start gap-x-1">
		<h2 id="use-title" class="mr-auto text-balance text-xl font-semibold tracking-tight sm:text-2xl">{USE_TITLE}</h2>
		<HelpTip>
			We counted {formatCount(data.vaults.all)} vaults that people put on GitHub, on {longDate(data.collected)}, and
			vaults kept elsewhere can differ. Git is left out, because it is how many of these got there.
		</HelpTip>
		<ShareButton chart="use" choice={{ period: range }} />
	</div>
	<p class="mt-1 max-w-3xl text-pretty text-muted-foreground" aria-live="polite">{describeUse(plugins, range)}.</p>

	<div class="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
		<ChartKey items={SHIFTS.map(({ id, label }) => ({ id, label, shape: 'line', tone: TONES[id].fill, fixed: true }))} />
		<div class="flex flex-wrap items-center gap-x-4 text-sm">
			<span class="text-muted-foreground">Vaults updated</span>
			<SegmentedControl
				label="Vaults updated"
				options={[
					{ value: 'quarter', label: 'Last 3 months' },
					{ value: 'year', label: 'Last year' },
					{ value: 'all', label: 'Any time' }
				]}
				bind:value={range}
			/>
		</div>
	</div>

	<div
		class="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(2.75rem,0.4fr)_minmax(0,1fr)] gap-x-2 text-[0.8125rem] sm:grid-cols-[15rem_minmax(0,1fr)_15rem] sm:gap-x-3 sm:text-sm"
		data-testid="in-use"
	>
		<p class="whitespace-nowrap pb-2 text-xs text-muted-foreground">Downloads, last year</p>
		<span></span>
		<p class="whitespace-nowrap pb-2 text-right text-xs text-muted-foreground">Vaults with it turned on</p>

		<ol>
			{#each plugins as plugin (plugin.id)}
				<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
				<li
					class="flex items-center justify-between gap-2 transition-opacity {faded(plugin.id, lit)}"
					style:height="{ROW}px"
					on:pointerenter={() => (lit = plugin.id)}
					on:pointerleave={() => (lit = null)}
					on:focusin={() => (lit = plugin.id)}
					on:focusout={() => (lit = null)}
					use:tipFor={tipOf(plugin)}
				>
					<span class="w-8 shrink-0 text-xs tabular-nums text-muted-foreground sm:w-11">{downloadsText(plugin.downloads)}</span>
					<a class={link} href="/plugins/{plugin.id}">{plugin.name}</a>
				</li>
			{/each}
		</ol>

		<svg
			viewBox="0 0 100 {plugins.length * ROW}"
			preserveAspectRatio="none"
			class="w-full overflow-visible"
			style:height="{plugins.length * ROW}px"
			aria-hidden="true"
		>
			{#each plugins as { id }, i (id)}
				{@const d = line(i, $moving[i])}
				<path
					{d}
					fill="none"
					stroke-width={lit === id ? 4 : 2.5}
					stroke-linecap="round"
					vector-effect="non-scaling-stroke"
					class="{TONES[shiftOf(i, places[i])].stroke} transition-[stroke-opacity] {lit && lit !== id ? '[stroke-opacity:0.15]' : ''}"
				/>
				<!-- Easier to point at than the line itself -->
				<!-- svelte-ignore a11y-no-static-element-interactions -->
				<path
					{d}
					fill="none"
					stroke="transparent"
					stroke-width="14"
					vector-effect="non-scaling-stroke"
					pointer-events="stroke"
					on:pointerenter={() => (lit = id)}
					on:pointerleave={() => (lit = null)}
				/>
			{/each}
		</svg>

		<ol class="relative">
			{#each byUse as { plugin, i } (plugin.id)}
				<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
				<li
					class="absolute inset-x-0 top-0 flex items-center justify-between gap-2 transition-opacity {faded(plugin.id, lit)}"
					style:height="{ROW}px"
					style:transform="translateY({$moving[i] * ROW}px)"
					on:pointerenter={() => (lit = plugin.id)}
					on:pointerleave={() => (lit = null)}
					on:focusin={() => (lit = plugin.id)}
					on:focusout={() => (lit = null)}
					use:tipFor={tipOf(plugin)}
				>
					<a class={link} href="/plugins/{plugin.id}">{plugin.name}</a>
					<span class="shrink-0 text-xs tabular-nums text-muted-foreground"
						>{shareText(plugin.vaults[range], data.vaults[range])}</span
					>
				</li>
			{/each}
		</ol>
	</div>

	<div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
		<a class="link-button link-button-main" href="/loadouts">Look inside {formatCount(data.shared)} vaults</a>
		<a class="link-button" href="/loadouts#add">Add yours</a>
	</div>
</section>
