<script lang="ts">
	// What happened in the subcategory lately, each with the plugin's own last three months
	import ArrowDownRight from 'lucide-svelte/icons/arrow-down-right';
	import ArrowUpRight from 'lucide-svelte/icons/arrow-up-right';
	import Crown from 'lucide-svelte/icons/crown';
	import Flag from 'lucide-svelte/icons/flag';
	import PackageCheck from 'lucide-svelte/icons/package-check';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Swords from 'lucide-svelte/icons/swords';
	import { describeWeek } from '$lib/downloads/axis';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { points } from '$lib/downloads/pointing';
	import { weekLink } from '$lib/downloads/week-link';
	import type { NewsItem, NewsKind } from '$lib/subcategory-news';
	import Words from './Words.svelte';

	export let news: NewsItem[];
	export let dataDate: string;

	const KINDS: Record<NewsKind, { label: string; icon: typeof Crown; tone: string }> = {
		lead: { label: 'New leader', icon: Crown, tone: 'bg-amber-200 text-amber-950' },
		close: { label: 'Close race', icon: Swords, tone: 'bg-amber-200 text-amber-950' },
		climbing: { label: 'Climbing', icon: ArrowUpRight, tone: 'bg-emerald-200 text-emerald-950' },
		falling: { label: 'Falling', icon: ArrowDownRight, tone: 'bg-orange-200 text-orange-950' },
		version: { label: 'New version', icon: PackageCheck, tone: 'bg-violet-200 text-violet-950' },
		new: { label: 'Just arrived', icon: Sparkles, tone: 'bg-sky-200 text-sky-950' },
		milestone: { label: 'Milestone', icon: Flag, tone: 'bg-pink-200 text-pink-950' }
	};
	const HEIGHT = 40;
	/** Cards stack on a phone, where more of them would bury the rest of the page */
	const ON_PHONE = 4;

	function shape(weeks: Array<number | null>) {
		const max = Math.max(1, ...weeks.map((week) => week ?? 0));
		const at = points(weeks.length);
		const spots = weeks.map((week, i) =>
			week === null ? null : { x: 100 * at[i], y: HEIGHT - 3 - (week / max) * (HEIGHT - 6) }
		);
		const known = spots.filter((spot): spot is { x: number; y: number } => spot !== null);
		return {
			at,
			spots,
			known,
			line: known.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
		};
	}
</script>

<ul class="grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
	{#each news as { kind, id, text, weeks }, i (id)}
		{@const { label, icon, tone } = KINDS[kind]}
		{@const { at, spots, known, line } = shape(weeks)}
		<li class="flex flex-col border-t py-4" class:max-sm:hidden={i >= ON_PHONE}>
			<p>
				<span
					class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium {tone}"
				>
					<svelte:component this={icon} class="h-3.5 w-3.5" aria-hidden="true" />
					{label}
				</span>
			</p>
			<p class="mb-4 mt-2.5 text-pretty"><Words {text} /></p>
			{#if known.length > 1}
				<PointChart
					{at}
					label="Downloads a week over the last three months"
					describe={(index) => ({
						...describeWeek(weeks[index], dataDate, weeks.length - 1 - index),
						hint: 'See this week on its page'
					})}
					href={(index) => `/plugins/${id}${weekLink(dataDate, weeks.length - 1 - index)}`}
					class="mt-auto"
					let:index
				>
					<svg
						viewBox="0 0 100 {HEIGHT}"
						preserveAspectRatio="none"
						class="block h-12 w-full"
						aria-hidden="true"
					>
						<path
							d="M{line}L{known[known.length - 1].x} {HEIGHT}L{known[0].x} {HEIGHT}Z"
							class="fill-emerald-600/15"
						/>
						<path
							d="M{line}"
							fill="none"
							stroke-width="2"
							stroke-linejoin="round"
							vector-effect="non-scaling-stroke"
							class="stroke-emerald-600"
						/>
					</svg>
					{@const spot = index === null ? null : spots[index]}
					{#if spot}
						<span
							class="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-ground"
							style="left:{spot.x}%;top:{(spot.y / HEIGHT) * 100}%"
						></span>
					{/if}
				</PointChart>
			{/if}
		</li>
	{/each}
</ul>
