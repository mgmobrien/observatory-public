<script lang="ts">
	// The most downloaded newcomers, by days since their first count
	import { formatCount, valueTicks } from '$lib/downloads/axis';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import LineName from '$lib/downloads/LineName.svelte';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { points } from '$lib/downloads/pointing';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import type { NewPlugin } from '$lib/page-data';

	/** Most downloaded first, at most as many as there are colors */
	export let plugins: NewPlugin[];

	/** The plugin pointed at in the list */
	let active: string | null = null;
	let width = 0;
	/** The plugins that the reader switched off in the key */
	let hidden = new Set<string>();

	$: colored = plugins.map((plugin, i) => ({ ...plugin, color: LINE_COLORS[i] }));
	$: drawn = colored.filter(({ id }) => !hidden.has(id));
	$: max = Math.max(1, ...drawn.map(({ downloads }) => downloads)) * 1.08;
	$: days = Math.max(...plugins.map(({ counts }) => counts.length)) - 1;

	const heights = (day: number) =>
		drawn.flatMap(({ id, counts }) => {
			const count = counts[day];
			return count == null ? [] : [{ id, height: count / max }];
		});

	const describeDay = (day: number, pointed: string | null) => ({
		pointed,
		value: day === 0 ? 'First count' : `${day} ${day === 1 ? 'day' : 'days'} later`,
		rows: drawn
			.map(({ id, name, counts, color }) => ({ id, name, count: counts[day], fill: color.fill }))
			.filter(({ count }) => count != null)
			.sort((a, b) => b.count! - a.count!)
			.map(({ id, name, count, fill }) => ({ id, name, fill, value: formatCount(count!) }))
	});

	const path = (counts: NewPlugin['counts'], max: number) =>
		'M' +
		counts.flatMap((count, day) => (count === null ? [] : [`${day} ${max - count}`])).join('L');
</script>

<ChartKey
	class="mb-3"
	items={colored.map(({ id, name, color }) => ({ id, label: name, shape: 'dot', tone: color.fill }))}
	bind:hidden
/>
<div class="pane chart-pane flex flex-col gap-x-6 gap-y-4 sm:flex-row" style:--glow={LINE_COLORS[0].glow}>
	<div class="min-w-0 flex-1">
		<div class="relative ml-9 h-64" bind:clientWidth={width}>
			{#each valueTicks(max) as value (value)}
				<div
					class="absolute inset-x-0 border-t text-xs text-muted-foreground"
					style="bottom:{(value / max) * 100}%"
					aria-hidden="true"
				>
					<span class="absolute -left-2 -translate-x-full -translate-y-1/2 tabular-nums"
						>{formatCount(value)}</span
					>
				</div>
			{/each}
			<PointChart
				place="beside"
				class="h-full"
				label="Downloads of the {plugins.length} most downloaded newcomers in the days after their first count. Use the arrow keys to read single days."
				at={points(days + 1)}
				describe={describeDay}
				lines={heights}
				let:index
				let:pointed
			>
				<svg
					class="absolute inset-0 h-full w-full overflow-visible"
					viewBox="0 0 {days} {max}"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					{#each drawn as { id, counts, color } (id)}
						<path
							d={path(counts, max)}
							fill="none"
							stroke-width={(active ?? pointed) === id ? 5 : 3}
							stroke-linecap="round"
							stroke-linejoin="round"
							vector-effect="non-scaling-stroke"
							class="{color.stroke} transition-[stroke-opacity] {(active ?? pointed ?? id) !== id
								? '[stroke-opacity:0.2]'
								: ''}"
						/>
					{/each}
					{#if index !== null}
						<line
							x1={index}
							x2={index}
							y1="0"
							y2={max}
							vector-effect="non-scaling-stroke"
							class="stroke-foreground/40"
						/>
					{/if}
				</svg>
				{#if index !== null}
					{#each drawn as { id, name, counts, color } (id)}
						{@const count = counts[index]}
						{#if count != null}
							<span
								class="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card {color.fill} {pointed && pointed !== id
									? 'opacity-30'
									: ''}"
								style="left:{(index / days) * 100}%;top:{100 - (count / max) * 100}%"
							></span>
							{#if id === pointed}
								<LineName {name} x={(index / days) * 100} y={100 - (count / max) * 100} {width} side="left" />
							{/if}
						{/if}
					{/each}
				{/if}
			</PointChart>
		</div>
		<div
			class="ml-9 flex justify-between border-t border-foreground/40 pt-1.5 text-xs text-muted-foreground"
			aria-hidden="true"
		>
			<span>First count</span>
			<span>{days === 1 ? '1 day' : `${days} days`} later</span>
		</div>
	</div>
	<ol class="grid shrink-0 grid-cols-2 content-start gap-x-3 sm:w-52 sm:grid-cols-1">
		{#each plugins as { id, name, downloads }, i (id)}
			<li class="min-w-0">
				<a
					href="/plugins/{id}"
					class="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
					on:pointerenter={() => (active = id)}
					on:pointerleave={() => (active = null)}
					on:focus={() => (active = id)}
					on:blur={() => (active = null)}
				>
					<span class="h-3 w-3 shrink-0 rounded-full {LINE_COLORS[i].fill}" aria-hidden="true"
					></span>
					<span class="text-link min-w-0 flex-1 truncate font-semibold">{name}</span>
					<span class="tabular-nums text-muted-foreground">{formatCount(downloads)}</span>
				</a>
			</li>
		{/each}
	</ol>
</div>
