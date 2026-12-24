<script lang="ts">
	// Values over time as a small line, from 0 to the highest. Where counts are
	// missing, a dotted line leads to the next one. It leads where the name beside it leads.
	import PointChart from './PointChart.svelte';
	import { points, type TipText } from './pointing';

	export let counts: Array<number | null>;
	export let width = 64;
	export let height = 24;
	export let describe: (index: number) => TipText;
	export let href: (index: number) => string;

	$: max = Math.max(1, ...counts.map((count) => count ?? 0));
	$: at = points(counts.length);
	$: places = counts.map((count, i) =>
		count === null
			? null
			: [at[i] * width, height - (count / max) * height].map((n) => +n.toFixed(1))
	);
	$: known = places.filter((place): place is number[] => place !== null);
	/** Stretches without a missing value in between */
	$: runs = places.reduce<number[][][]>(
		(runs, place, i) => {
			if (!place) return runs;
			if (places[i - 1]) runs[runs.length - 1].push(place);
			else runs.push([place]);
			return runs;
		},
		[]
	);
	const draw = (run: number[][]) => `M${run.map((place) => place.join(' ')).join('L')}`;
	$: gaps = runs.slice(1).map((run, i) => draw([runs[i][runs[i].length - 1], run[0]]));
	$: last = known[known.length - 1];
</script>

<!-- The padding makes the line easier to hit -->
<PointChart
	{at}
	{describe}
	{href}
	label=""
	listed
	class="-my-2 shrink-0 py-2"
	style="width:{width}px"
	let:index
>
	{@const spot = index === null ? last : places[index]}
	<svg
		{width}
		{height}
		viewBox="0 0 {width} {height}"
		class="block overflow-visible"
		aria-hidden="true"
	>
		<path
			d={runs
				.map((run) => `${draw(run)}L${run[run.length - 1][0]} ${height}L${run[0][0]} ${height}Z`)
				.join('')}
			class="fill-emerald-600/15"
		/>
		{#if gaps.length}
			<path
				d={gaps.join('')}
				fill="none"
				stroke-width="1.5"
				stroke-dasharray="1.5 3"
				class="stroke-emerald-600/70"
				data-testid="missing"
			/>
		{/if}
		<path
			d={runs.map((run) => (run.length > 1 ? draw(run) : `${draw(run)}h0`)).join('')}
			fill="none"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="stroke-emerald-600"
		/>
		{#if index !== null}
			<line
				x1={at[index] * width}
				x2={at[index] * width}
				y1="0"
				y2={height}
				class="stroke-foreground/40"
			/>
		{/if}
		{#if spot}
			<circle
				cx={spot[0]}
				cy={spot[1]}
				r={index === null ? 2.5 : 4}
				class={index === null ? 'fill-emerald-600' : 'fill-foreground'}
			/>
		{/if}
	</svg>
</PointChart>
