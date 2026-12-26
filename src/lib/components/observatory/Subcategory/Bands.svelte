<script lang="ts">
	// Who people download, week by week: one band of color for each of the largest plugins, and a gray
	// one for all others. Pointing at a band reads that plugin and week, and a click or a tap brings
	// the plugin up below. The key hides bands, which gives the small ones room.
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { placeLabel, stack, outline } from '$lib/bands';
	import {
		dateTicks,
		formatCompact,
		formatCount,
		shortDate,
		valueTicks
	} from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import { DIP, DIP_NOTE } from '$lib/downloads/notes';
	import { placeTip, pointing, speak, tip } from '$lib/downloads/pointing';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { toDate, toDay } from '$lib/downloads/series';
	import { SPANS, type Bands, type Span, type SubcategoryPlugin } from '$lib/subcategory-page';
	import { onDestroy, onMount } from 'svelte';
	import { askedOf, listHidden, pickFrom, readHidden, type ShareChoice } from '$lib/share';

	export let bands: Bands;
	export let plugins: SubcategoryPlugin[];
	export let dataDate: string;

	const OTHERS = 'others';
	const GRAY = {
		area: 'fill-zinc-300 dark:fill-zinc-700',
		fill: 'bg-zinc-300 dark:bg-zinc-700',
		ink: 'text-zinc-950 dark:text-zinc-50'
	};
	const SPAN_LABELS: Record<Span, [string, string]> = {
		13: ['3 months', '3 mo'],
		26: ['6 months', '6 mo'],
		52: ['Year', 'Year'],
		156: ['3 years', '3 yr']
	};
	/** Sizes that the names are fitted to. The chart is never much smaller than these. */
	const WIDE = { width: 900, height: 400 };
	const NARROW = { width: 330, height: 340 };

	const spans = SPANS.filter((span) => bands.shown[span]);
	let picked = String(spans.includes(52) ? 52 : spans[spans.length - 1]);
	/** With fewer downloads than this in a week, shares jump about by chance */
	const STEADY_WEEK = 300;
	let measure: 'share' | 'downloads' =
		Math.min(...bands.all.slice(-Number(picked))) >= STEADY_WEEK ? 'share' : 'downloads';
	const opening = { picked, measure };
	let hidden = new Set<string>();
	/** What a link to this chart carries */
	export let choice: ShareChoice = {};
	$: choice = {
		measure: measure === opening.measure ? undefined : measure,
		period: picked === opening.picked ? undefined : picked,
		hide: listHidden(hidden)
	};
	onMount(() => {
		const asked = askedOf('bands');
		picked = pickFrom(spans.map(String), asked?.period) ?? picked;
		measure = pickFrom(['share', 'downloads'], asked?.measure) ?? measure;
		hidden = readHidden(asked);
	});
	let chosen: string | null = null;
	let index: number | null = null;
	let node: HTMLElement;

	$: span = Number(picked) as Span;
	$: weeks = Math.min(span, bands.weeks);
	$: byId = new Map(bands.plugins.map((plugin) => [plugin.id, plugin]));
	$: largest = bands.shown[span]!.map((id) => byId.get(id)!);
	$: others = {
		id: OTHERS,
		name: 'All others',
		weeks: bands.all
			.map((all, i) => largest.reduce((rest, { weeks }) => rest - (weeks[i] ?? 0), all))
			.slice(-weeks)
	};
	$: hasOthers = others.weeks.some((week) => week > 0);
	$: all = [
		...largest.map(({ id, name, color, weeks: line }) => ({
			id,
			name,
			weeks: line.slice(-weeks),
			...LINE_COLORS[color]
		})),
		...(hasOthers ? [{ ...others, ...GRAY }] : [])
	];
	$: drawn = all.filter(({ id }) => !hidden.has(id));
	$: layers = stack(drawn, measure === 'share').map((layer, i) => ({
		...layer,
		area: drawn[i].area,
		ink: drawn[i].ink,
		path: outline(layer),
		wide: placeLabel(layer, WIDE),
		narrow: placeLabel(layer, NARROW)
	}));
	$: totals = Array.from({ length: weeks }, (_, i) =>
		drawn.reduce((sum, { weeks }) => sum + (weeks[i] ?? 0), 0)
	);
	$: top = Math.max(1, ...totals);

	const weekEnd = (at: number, count: number, end: string) =>
		toDate(toDay(end) - 7 * (count - 1 - at));
	$: from = weekEnd(0, weeks, dataDate);
	$: dates = dateTicks(from, dataDate).map(({ date, label }) => ({
		label,
		left: ((toDay(date) - toDay(from)) / (toDay(dataDate) - toDay(from))) * 100
	}));

	// One number for each week of each band, so that the arrow keys walk along a band and then to the next
	$: at = Array.from({ length: drawn.length * weeks }, (_, i) => i);
	$: spot =
		index === null || index >= at.length
			? null
			: { band: Math.floor(index / weeks), week: index % weeks };
	$: reset(picked, hidden);
	function reset(..._: unknown[]) {
		if (index !== null) read(null, false);
	}

	function find(x: number, y: number): number | null {
		const { width, height } = node.getBoundingClientRect();
		const place = Math.min(1, Math.max(0, x / width)) * (weeks - 1);
		const week = Math.round(place);
		const level = 100 - (y / height) * 100;
		// Between two weeks the edges bend, and a straight line is close enough to find the band
		const low = Math.floor(place);
		const between = (line: number[]) =>
			line[low] + (place - low) * ((line[low + 1] ?? line[low]) - line[low]);
		const band = layers.findIndex(
			(layer) => level >= between(layer.low) && level < between(layer.high)
		);
		return band < 0 ? null : band * weeks + week;
	}

	const describe = (at: number) => {
		const { id, name, weeks: line } = drawn[Math.floor(at / weeks)];
		const week = at % weeks;
		const value = line[week];
		const share = value === null || !totals[week] ? null : value / totals[week];
		const when = `week to ${shortDate(weekEnd(week, weeks, dataDate))}`;
		return {
			value: share === null ? `${name}: no count` : `${name}: ${percent(share)}`,
			note: value === null ? `W${when.slice(1)}` : `${formatCount(value)} downloads in the ${when}`,
			hint: id === OTHERS ? undefined : 'Click to see what it does'
		};
	};
	const percent = (share: number) =>
		share > 0 && share < 0.01 ? 'less than 1%' : `${Math.round(100 * share)}%`;

	function read(next: number | null, byKey: boolean) {
		index = next;
		if (next === null) return tip.set(null);
		// A finger has no way to click without reading first, so its tap does both
		const byTouch = !byKey && matchMedia('(hover: none)').matches;
		const text = { ...describe(next), ...(byTouch && { hint: undefined }) };
		placeTip(node, weeks > 1 ? (next % weeks) / (weeks - 1) : 0.5, text, 'beside');
		if (byKey) speak(text);
		if (byTouch) choose(next);
	}
	function choose(at: number) {
		const { id } = drawn[Math.floor(at / weeks)];
		if (id !== OTHERS) chosen = id;
	}
	onDestroy(() => index !== null && tip.set(null));

	$: shownId =
		chosen && drawn.some(({ id }) => id === chosen)
			? chosen
			: (drawn.find(({ id }) => id)?.id ?? null);
	$: detail = plugins.find(({ id }) => id === shownId);
	$: hiddenNames = all.filter(({ id }) => hidden.has(id)).map(({ name }) => name);
</script>

<div class="flex flex-wrap items-center justify-between gap-x-10 gap-y-2">
	<SegmentedControl
		label="What to show"
		options={[
			{ value: 'share', label: 'Share' },
			{ value: 'downloads', label: 'Downloads' }
		]}
		bind:value={measure}
	/>
	{#if spans.length > 1}
		<SegmentedControl
			label="Period"
			options={spans.map((span) => ({
				value: String(span),
				label: SPAN_LABELS[span][0],
				short: SPAN_LABELS[span][1]
			}))}
			bind:value={picked}
		/>
	{/if}
</div>

<div class="mt-5">
	<ChartKey
		items={all.map(({ id, name, fill }) => ({ id, label: name, shape: 'dot', tone: fill }))}
		bind:hidden
	/>

	<p class="mb-2 mt-1 text-xs text-muted-foreground">
		{measure === 'share' ? 'Share of each week’s downloads' : 'Weekly downloads'}{hiddenNames.length
			? `, without ${new Intl.ListFormat('en').format(hiddenNames.map((name) => (name === 'All others' ? 'all others' : name)))}`
			: ''} (select a name to hide it)
	</p>
	{#if drawn.length}
		<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
		<div
			bind:this={node}
			class="relative h-[340px] touch-pan-y select-none overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-[400px]"
			class:cursor-pointer={spot && drawn[spot.band].id !== OTHERS}
			role="img"
			aria-label="Bands of color for {drawn
				.map(({ name }) => name)
				.join(', ')} over the last {weeks} weeks. The list further down gives each plugin's number."
			tabindex="0"
			use:pointing={{ at, find, index, read, choose }}
		>
			<svg
				class="absolute inset-0 h-full w-full"
				viewBox="0 0 {weeks - 1} 100"
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				{#each layers as { id, path, area }, i (id)}
					<path
						d={path}
						stroke-width="1.5"
						vector-effect="non-scaling-stroke"
						class="stroke-ground transition-[fill-opacity,stroke-opacity] duration-150 {area} {spot && spot.band !== i
							? '[fill-opacity:0.4] [stroke-opacity:0.4]'
							: ''}"
					/>
				{/each}
				{#if spot}
					<line
						x1={spot.week}
						x2={spot.week}
						y1="0"
						y2="100"
						vector-effect="non-scaling-stroke"
						class="stroke-foreground/60"
					/>
				{/if}
			</svg>
			{#if measure === 'downloads'}
				{#each valueTicks(top) as value (value)}
					<div
						class="pointer-events-none absolute inset-x-0 border-t border-foreground/15"
						style="top:{100 - (value / top) * 100}%"
					>
						<span
							class="absolute left-1.5 top-0.5 rounded bg-ground/80 px-1 text-xs tabular-nums text-foreground"
							>{formatCompact(value)}</span
						>
					</div>
				{/each}
			{/if}
			{#each layers as { id, name, ink, wide, narrow }, i (id)}
				{#each [{ label: wide, show: 'hidden sm:block' }, { label: narrow, show: 'sm:hidden' }] as { label, show }}
					{#if label}
						<span
							class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-semibold leading-none tracking-tight transition-opacity {ink} {show} {spot &&
							spot.band !== i
								? 'opacity-40'
								: ''}"
							style="left:{label.x}%;top:{label.y}%;font-size:{label.size}px"
							aria-hidden="true">{name}</span
						>
					{/if}
				{/each}
			{/each}
		</div>
		<div class="relative h-6 text-xs text-muted-foreground" aria-hidden="true">
			{#each dates as { label, left } (left)}
				<span
					class="absolute top-1.5 whitespace-nowrap"
					style={left > 95
						? 'right:0'
						: left < 4
							? 'left:0'
							: `left:${left}%;transform:translateX(-50%)`}>{label}</span
				>
			{/each}
		</div>
	{:else}
		<p class="px-4 py-16 text-center text-muted-foreground">
			Everything is hidden until you select a name above.
		</p>
	{/if}
	{#if measure === 'downloads' && from <= DIP.to && dataDate >= DIP.from}
		<p class="mt-2 text-xs text-muted-foreground">{DIP_NOTE}</p>
	{/if}
</div>

{#if detail}
	{@const tone = all.find(({ id }) => id === shownId)?.fill}
	<div
		class="mt-5 flex flex-col gap-x-6 gap-y-3 border-t pt-4 sm:flex-row sm:items-center"
		aria-live="polite"
	>
		<div class="min-w-0 flex-1">
			<p class="flex items-center gap-2 font-semibold">
				<span class="h-3 w-3 shrink-0 rounded-full {tone}" aria-hidden="true"></span>
				{detail.name}
				<span class="text-sm font-normal text-muted-foreground">
					{detail.week === null
						? 'Not counted this week'
						: `${formatCount(detail.week)} this week${detail.change === null ? '' : `, ${percentText(detail.change)}`}`}
				</span>
			</p>
			<p class="mt-1 text-sm text-muted-foreground">{detail.description}</p>
			{#if detail.version}
				<p class="mt-1 text-xs text-muted-foreground">Latest version {shortDate(detail.version)}</p>
			{/if}
		</div>
		<a class="link-button shrink-0 self-start sm:self-center" href="/plugins/{detail.id}"
			>Open {detail.name.length > 24 ? 'its page' : detail.name}
			<ArrowRight class="h-4 w-4" aria-hidden="true" /></a
		>
	</div>
{/if}
