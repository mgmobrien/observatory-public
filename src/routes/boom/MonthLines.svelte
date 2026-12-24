<script lang="ts">
	// Lines of monthly values, with a key that names them
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import { dateTicks, formatDate, valueTicks } from '$lib/downloads/axis';
	import type { LINE_COLORS } from '$lib/downloads/colors';
	import type { MonthSeries } from '$lib/plugin-boom';

	type Line = MonthSeries & {
		color: (typeof LINE_COLORS)[number];
		/** What the key says after the name */
		note?: string;
		/** The line the page is about */
		main?: boolean;
	};

	export let months: string[];
	export let lines: Line[];
	export let label: string;
	export let unit: string;
	export let format: (value: number) => string;
	/** Smallest distance between two grid lines */
	export let step = 1;
	/** A month to mark, and what happened in it */
	export let mark: { month: string; text: string } | null = null;

	let hovered: number | null = null;
	/** The line pointed at */
	let pointed: string | null = null;
	/** The lines that the reader switched off in the key */
	let hidden = new Set<string>();

	const monthName = (month: string) => formatDate(`${month}-01`, { month: 'long', year: 'numeric' });

	$: drawn = lines.filter(({ id }) => !hidden.has(id));
	$: max = Math.max(step, ...drawn.flatMap(({ values }) => values.map((value) => value ?? 0))) * 1.05;
	$: dates = dateTicks(`${months[0]}-01`, `${months[months.length - 1]}-01`).map((tick) => ({
		...tick,
		position: months.indexOf(tick.date.slice(0, 7)) + 0.5
	}));
	$: marked = mark ? months.indexOf(mark.month) : -1;

	function path(values: Array<number | null>, max: number): string {
		let drawing = false;
		return values
			.map((value, i) => {
				if (value === null) {
					drawing = false;
					return '';
				}
				const point = `${drawing ? 'L' : 'M'}${i + 0.5} ${(max - value).toFixed(4)}`;
				drawing = true;
				return point;
			})
			.join('');
	}
</script>

{#if lines.length > 1}
	<ChartKey
		class="mb-3"
		items={lines.map(({ id, name, note, color }) => ({
			id,
			label: note ? `${name}, ${note}` : name,
			shape: 'line',
			tone: color.fill
		}))}
		bind:hidden
	/>
{/if}
<ChartFrame
	glow={lines[0].color.glow}
	{label}
	{unit}
	{max}
	{format}
	{dates}
	count={months.length}
	valueLines={valueTicks(max, step)}
	spots={(index) =>
		drawn.flatMap(({ id, name, values, color }) => {
			const value = values[index];
			return value == null ? [] : [{ id, name, value, fill: color.fill }];
		})}
	bind:hovered
	bind:pointed
>
	{#if marked >= 0}
		<line
			x1={marked + 0.5}
			x2={marked + 0.5}
			y1="0"
			y2={max}
			stroke-dasharray="4 4"
			vector-effect="non-scaling-stroke"
			class="stroke-foreground/50"
		/>
	{/if}
	{#each drawn as { id, values, color, main } (id)}
		<path
			d={path(values, max)}
			fill="none"
			stroke-width={(main ? 4 : 2.5) + (pointed === id ? 1.5 : 0)}
			stroke-linejoin="round"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
			class="{color.stroke} transition-[stroke-opacity] {pointed && pointed !== id
				? '[stroke-opacity:0.2]'
				: ''}"
		/>
	{/each}
	{#if hovered !== null}
		<line
			x1={hovered + 0.5}
			x2={hovered + 0.5}
			y1="0"
			y2={max}
			vector-effect="non-scaling-stroke"
			class="stroke-foreground/40"
		/>
	{/if}
	<svelte:fragment slot="tooltip" let:index>
		<p>{monthName(months[index])}</p>
		<LineRows
			{pointed}
			rows={[...drawn]
				.sort((a, b) => (b.values[index] ?? -1) - (a.values[index] ?? -1))
				.map(({ id, name, values, color }) => {
					const value = values[index];
					return { id, name, fill: color.fill, value: value == null ? 'No number' : format(value) };
				})}
		/>
		{#if index === marked && mark}<p class="mt-1">{mark.text}</p>{/if}
	</svelte:fragment>
	<div slot="beneath" class="border-t border-foreground/40"></div>
</ChartFrame>
