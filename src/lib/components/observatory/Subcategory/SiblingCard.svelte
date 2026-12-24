<script lang="ts">
	import { goto } from '$app/navigation';
	import { onDestroy } from 'svelte';
	import { outline, stack } from '$lib/bands';
	import { formatCount, shortDate } from '$lib/downloads/axis';
	import { bandAt, nearest, placeTip, pointing, points, tip, type Place } from '$lib/downloads/pointing';
	import { toDate, toDay } from '$lib/downloads/series';
	import { subcategoryLink } from '$lib/subcategories';
	import type { SubcategoryCard } from '$lib/subcategory-page';

	export let card: SubcategoryCard;
	export let categoryId: string;
	export let dataDate: string;

	/** The same three colors on every card, explained by the names above its chart */
	const COLORS = [
		{ area: 'fill-emerald-600 dark:fill-emerald-500', dot: 'bg-emerald-600 dark:bg-emerald-500' },
		{ area: 'fill-sky-400 dark:fill-sky-600', dot: 'bg-sky-400 dark:bg-sky-600' },
		{ area: 'fill-amber-300 dark:fill-amber-500', dot: 'bg-amber-300 dark:bg-amber-500' }
	];
	const REST = {
		area: 'fill-zinc-200 dark:fill-zinc-700',
		dot: 'bg-zinc-200 dark:bg-zinc-700'
	};

	let node: HTMLElement;
	let index: number | null = null;
	/** The name of the band pointed at */
	let pointed: string | null = null;

	$: href = subcategoryLink({ id: card.id, category: categoryId });
	$: count = card.strip[0]?.weeks.length ?? 0;
	$: rest = Array.from({ length: count }, (_, week) =>
		Math.max(0, 1 - card.strip.reduce((sum, { weeks }) => sum + weeks[week], 0))
	);
	$: bands = [
		...card.strip.map(({ name, weeks }, i) => ({ name, weeks, ...COLORS[i] })),
		// Rounded shares leave a sliver where there are no others
		...(card.count > card.strip.length ? [{ name: 'All others', weeks: rest, ...REST }] : [])
	];
	$: paths = stack(
		bands.map(({ name, weeks }, i) => ({ id: String(i), name, weeks })),
		true
	).map(outline);

	/** Runs before each `read`, so another band in the same week needs a new tip here */
	function follow(place: Place) {
		const week = nearest(points(count), place.x / place.width);
		let top = 0;
		const tops = bands.map(({ name, weeks }) => ({ id: name, height: (top += weeks[week]) }));
		const next = bandAt(place, tops);
		if (next === pointed) return;
		pointed = next;
		if (index !== null) read(index);
	}
	function read(next: number | null) {
		index = next;
		if (next === null) {
			pointed = null;
			return tip.set(null);
		}
		const end = toDate(toDay(dataDate) - 7 * (count - 1 - next));
		placeTip(node, count > 1 ? next / (count - 1) : 0.5, {
			value: `Week to ${shortDate(end)}`,
			pointed,
			...(card.strip.some(({ weeks }) => weeks[next])
				? {
						rows: bands.map(({ name, dot, weeks }) => ({
							fill: dot,
							name,
							value: `${Math.round(100 * weeks[next])}%`
						}))
					}
				: { note: 'No downloads counted for the largest plugins' }),
			hint: `Open ${card.name}`
		});
	}
	onDestroy(() => index !== null && tip.set(null));
</script>

<div class="flex-1 p-4 pb-3">
	<h3 class="font-semibold">
		<a class="text-link cover-link" {href}>{card.name}</a>
	</h3>
	<p class="mt-1 text-sm text-muted-foreground">{card.description}</p>
	<p class="mt-1 text-xs text-muted-foreground">
		{formatCount(card.count)} plugin{card.count === 1 ? '' : 's'}, {formatCount(card.week)} downloads
		this week
	</p>
</div>
<ul class="flex flex-wrap gap-x-3 gap-y-1 px-4 pb-2 text-xs">
	{#each bands as { name, dot }}
		<li class="flex min-w-0 items-center gap-1.5">
			<span class="h-2.5 w-2.5 shrink-0 rounded-full {dot}" aria-hidden="true"></span>
			<span class="truncate">{name}</span>
		</li>
	{/each}
</ul>
<!-- The link above does the same from the keyboard, and the page behind it has these numbers -->
<div
	bind:this={node}
	class="relative z-10 h-20 cursor-pointer touch-pan-y"
	aria-hidden="true"
	use:pointing={{ at: points(count), index, read, follow, choose: () => goto(href) }}
>
	<svg viewBox="0 0 {Math.max(1, count - 1)} 100" preserveAspectRatio="none" class="h-full w-full">
		{#each paths as path, i}
			<path
				d={path}
				class="stroke-card transition-[fill-opacity,stroke-opacity] {bands[i].area} {pointed && pointed !== bands[i].name
					? '[fill-opacity:0.4] [stroke-opacity:0.4]'
					: ''}"
				stroke-width="1"
				vector-effect="non-scaling-stroke"
			/>
		{/each}
		{#if index !== null}
			<line
				x1={index}
				x2={index}
				y1="0"
				y2="100"
				vector-effect="non-scaling-stroke"
				class="stroke-foreground/70"
			/>
		{/if}
	</svg>
</div>
