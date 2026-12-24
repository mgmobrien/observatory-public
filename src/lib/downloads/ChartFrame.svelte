<script lang="ts">
	// The parts every download chart shares: grid, date axis, pointer and keyboard reading, and
	// the tooltip. It is plain HTML and SVG, so the chart is there before any script runs.
	// The marks go in the default slot, in a coordinate system `count` wide and `max` high.
	import { tick } from 'svelte';
	import { formatCompact, type DateTick } from './axis';
	import LineName from './LineName.svelte';
	import { bandAt, columns, lineAt, pointing, spoken, type Place } from './pointing';

	export let label: string;
	/** Number of positions along the date axis */
	export let count: number;
	export let max: number;
	export let valueLines: number[];
	/** What the values count, such as "Downloads a week" */
	export let unit: string;
	export let dates: Array<DateTick & { position: number }>;
	/** Svelte only uses a default at the start, so a caller that goes back to undefined needs this */
	export let format: ((value: number) => string) | undefined = undefined;
	/** Where one period ends and the next one begins, for a chart of two */
	export let split: number | null = null;
	export let hovered: number | null = null;
	/** A value that stays marked while nothing is being read, such as one that a link led to */
	export let pinned: number | null = null;
	/** Called on a click, a second tap or Enter. `choosable` says for which values. */
	export let choose: ((index: number) => void) | undefined = undefined;
	export let choosable: (index: number) => boolean = () => true;
	/**
	 * Dots on the lines at the value being read, in the same units as `max`. With an `id` and a
	 * `name`, a line can be pointed at: see `pointed`.
	 */
	export let spots: (index: number) => Spot[] = () => [];
	/** Set where the lines are the upper edges of bands that stand on each other */
	export let stacked = false;
	/** The id of the line pointed at. The caller draws it stronger than the others. */
	export let pointed: string | null = null;

	/** The chart's main color, which lights the pane behind it */
	export let glow: string | undefined = undefined;
	/**
	 * The classes of that pane. Pass '' when the chart already stands on one, or
	 * 'max-lg:pane max-lg:chart-pane' when it does so on wide screens only.
	 */
	export let pane = 'pane chart-pane';

	interface Spot {
		value: number;
		fill: string;
		id?: string;
		name?: string;
	}

	let tooltip: HTMLElement;
	let width = 0;
	$: formatLine = format ?? formatCompact;
	$: at = columns(count);
	$: shown = hovered ?? pinned;

	// Set inside a function, because `$: hovered = …` would also run on every change of `hovered`
	$: clear(label);
	function clear(_: string) {
		hovered = null;
		pointed = null;
	}

	$: here = shown === null ? [] : spots(shown);
	$: tagged = here.find(({ id }) => id && id === pointed);
	$: forget(here);
	/** A line without a value here, or one that was just hidden, is no longer pointed at */
	function forget(here: Spot[]) {
		if (pointed && !here.some(({ id }) => id === pointed)) pointed = null;
	}

	/** For lines that can be told apart, and only where there are several */
	const heights = (index: number) => {
		const lines = spots(index).flatMap(({ id, value }) => (id ? [{ id, height: value / max }] : []));
		return lines.length > 1 ? lines : [];
	};
	function follow(place: Place) {
		pointed = stacked
			? bandAt(place, heights(Math.max(0, Math.min(count - 1, Math.floor((place.x / place.width) * count)))))
			: lineAt(place, at, heights);
	}

	/** The up and down keys go from line to line at the value being read */
	async function step(event: KeyboardEvent) {
		if (hovered === null || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
		const lines = heights(hovered).sort((a, b) => b.height - a.height);
		if (!lines.length) return;
		event.preventDefault();
		const now = lines.findIndex(({ id }) => id === pointed);
		const down = event.key === 'ArrowDown';
		const next = now < 0 ? (down ? 0 : lines.length - 1) : now + (down ? 1 : -1);
		pointed = lines[Math.max(0, Math.min(lines.length - 1, next))].id;
		await tick();
		spoken.set(tooltip?.querySelector<HTMLElement>('[data-pointed]')?.innerText ?? '');
	}

	const percent = (position: number) => (position / count) * 100;

	/** A thin line at each new year, except where it would stand right beside another one or the edge */
	$: newYears = dates
		.filter(({ date }) => date.endsWith('-01-01'))
		.map(({ position }) => position)
		.filter((position) => position > count * 0.04 && Math.abs(position - (split ?? Infinity)) > count * 0.04);
	$: dividers = split === null ? newYears : [...newYears, split];

	async function read(index: number | null, byKey: boolean) {
		hovered = index;
		if (index === null) pointed = null;
		if (index === null && byKey) pinned = null;
		if (!byKey || index === null) return;
		await tick();
		spoken.set(tooltip?.innerText ?? '');
	}
</script>

<div class={pane} style:--glow={glow}>
<p class="mb-3 text-xs text-muted-foreground">{unit}</p>
<div class="relative pl-10 sm:pl-12">
<slot name="above" />
<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
<div
	class="relative h-60 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-80"
	role="img"
	aria-label={label}
	tabindex="0"
	bind:clientWidth={width}
	on:keydown={step}
	class:cursor-pointer={choose && hovered !== null && choosable(hovered)}
	use:pointing={{
		at,
		index: shown,
		read,
		follow,
		choose: (index) => choosable(index) && choose?.(index)
	}}
>
	{#each valueLines as value (value)}
		<div
			class="pointer-events-none absolute inset-x-0 border-t border-foreground/10"
			style="top: {100 - (value / max) * 100}%"
		>
			<span
				class="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-muted-foreground"
				>{formatLine(value)}</span
			>
		</div>
	{/each}
	{#each dividers as position (position)}
		<div
			class="pointer-events-none absolute inset-y-0 border-l border-foreground/20"
			style="left: {(position / count) * 100}%"
			data-testid="divider"
		></div>
	{/each}
	<svg
		class="absolute inset-0 h-full w-full"
		viewBox="0 0 {count} {max}"
		preserveAspectRatio="none"
		aria-hidden="true"
	>
		<slot />
	</svg>
	{#if shown !== null}
		{#each here as { value, fill, id }}
			<span
				class="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card {fill} {tagged
					? id === pointed
						? 'z-[1]'
						: 'opacity-30'
					: ''}"
				style="left: {percent(shown + 0.5)}%; top: {100 - (value / max) * 100}%"
			></span>
		{/each}
		{#if tagged?.name}
			<LineName
				name={tagged.name}
				x={percent(shown + 0.5)}
				y={100 - (tagged.value / max) * 100}
				{width}
				side={percent(shown) < 50 ? 'left' : 'right'}
			/>
		{/if}
		<!-- It may reach into the padding and the axis beside the plot, but not off a phone's screen -->
		<div
			bind:this={tooltip}
			class="pointer-events-none absolute top-0 z-10 w-max rounded-md bg-foreground px-3 py-2 text-xs text-background shadow-md"
			style={percent(shown) < 50
				? `left: calc(${percent(shown + 0.5)}% + 12px); max-width: min(16rem, ${100 - percent(shown + 0.5)}%)`
				: `right: calc(${100 - percent(shown + 0.5)}% + 12px); max-width: min(16rem, calc(${percent(shown + 0.5)}% + 1.5rem))`}
			data-testid="chart-values"
		>
			<slot name="tooltip" index={shown ?? 0} />
		</div>
	{/if}
</div>
<slot name="beneath" />
<div class="relative h-6 text-xs text-muted-foreground" aria-hidden="true">
	{#each dates as { date, label, position } (date)}
		{@const left = percent(position)}
		<span
			class="absolute top-1.5 whitespace-nowrap"
			style={left > 94
				? 'right: 0'
				: left < 4
					? 'left: 0'
					: `left: ${left}%; transform: translateX(-50%)`}>{label}</span
		>
	{/each}
</div>
</div>
</div>
