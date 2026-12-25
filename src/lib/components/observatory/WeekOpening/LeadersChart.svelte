<script lang="ts">
	// How the most downloaded plugins changed places from week to week
	import { toggled } from '$lib/downloads/ChartKey.svelte';
	import KeyToggle from '$lib/downloads/KeyToggle.svelte';
	import { describeWeek, formatCount } from '$lib/downloads/axis';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import { points, tipFor } from '$lib/downloads/pointing';
	import { weekLink } from '$lib/downloads/week-link';
	import type { LeaderPlaces } from '$lib/page-data';
	import { ordinal } from '$lib/plugin-opening';

	export let places: LeaderPlaces;
	/** Last day of the newest week */
	export let end: string;

	/** Places below this share the bottom line */
	const LAST = 11;

	let active: string | null = null;
	/** The plugins that the reader switched off beside the chart */
	export let hidden = new Set<string>();
	/** The week pointed at, on the active line */
	let activeWeek: number | null = null;

	$: ({ plugins } = places);
	$: weeks = plugins[0].ranks.length;
	$: at = points(weeks);
	/** One place to point at for each week of each line. Places on the bottom line are left out. */
	$: spots = plugins.flatMap(({ id, name, ranks, counts }, line) =>
		ranks.flatMap((rank, i) => {
			if (rank === null || rank >= LAST || hidden.has(id)) return [];
			const ago = weeks - 1 - i;
			const { value, note } = describeWeek(counts[i], end, ago);
			return [
				{
					id,
					line,
					week: i,
					rank,
					href: `/plugins/${id}${weekLink(end, ago)}`,
					tip: {
						value: name,
						note: `${ordinal(rank)} with ${value} in the ${note!.charAt(0).toLowerCase()}${note!.slice(1)}`,
						hint: 'Open this week in the full chart',
						tap: true
					}
				}
			];
		})
	);

	function point(id: string | null, week: number | null = null) {
		active = id;
		activeWeek = week;
	}

	/** Lines bend between weeks. Weeks without a count leave a gap. */
	function path(ranks: Array<number | null>): string {
		return ranks
			.map((rank, i) => {
				if (rank === null) return '';
				const y = Math.min(rank, LAST) - 0.5;
				const before = ranks[i - 1];
				if (!before) return `M${i} ${y}`;
				return `C${i - 0.5} ${Math.min(before, LAST) - 0.5} ${i - 0.5} ${y} ${i} ${y}`;
			})
			.join('');
	}
</script>

<div class="relative flex h-full min-h-[24rem] gap-2">
	<div class="flex w-5 flex-col text-xs tabular-nums text-muted-foreground" aria-hidden="true">
		{#each { length: LAST } as _, i}
			<span class="flex flex-1 items-center">{i + 1 < LAST ? i + 1 : `${LAST}+`}</span>
		{/each}
	</div>
	<div class="relative min-w-0 flex-1">
		<svg
			class="absolute inset-0 h-full w-full overflow-visible"
			viewBox="0 0 {weeks - 1} {LAST}"
			preserveAspectRatio="none"
			role="img"
			aria-label="Places of the {plugins.length} most downloaded plugins over {weeks} weeks. {plugins
				.map(({ name }, i) => `${i + 1}. ${name}`)
				.join(', ')}."
		>
			{#each plugins as { id, ranks }, i (id)}
				<path
					d={hidden.has(id) ? '' : path(ranks)}
					fill="none"
					stroke-width={active === id ? 8 : 5}
					stroke-linecap="round"
					vector-effect="non-scaling-stroke"
					class="transition-[stroke-opacity] {LINE_COLORS[i].stroke} {active && active !== id
						? '[stroke-opacity:0.2]'
						: ''}"
				/>
			{/each}
		</svg>
		<!-- Not for the keyboard: 130 stops would be in the way, and the names lead to the same pages -->
		<div aria-hidden="true">
			{#each spots as { id, line, week, rank, href, tip } (`${id} ${week}`)}
				<a
					{href}
					tabindex="-1"
					class="absolute flex items-center justify-center"
					style="left:{(at[week] - 0.5 / (weeks - 1)) * 100}%;width:{100 / (weeks - 1)}%;top:{((rank - 1) /
						LAST) *
						100}%;height:{100 / LAST}%"
					use:tipFor={tip}
					on:pointerenter={() => point(id, week)}
					on:pointerleave={() => point(null)}
					on:focus={() => point(id, week)}
					on:blur={() => point(null)}
				>
					{#if active === id && activeWeek === week}
						<span class="h-4 w-4 shrink-0 rounded-full ring-2 ring-ground {LINE_COLORS[line].fill}"
						></span>
					{/if}
				</a>
			{/each}
		</div>
	</div>
	<ol class="relative w-32 sm:w-44" aria-label="Most downloaded this week">
		{#each plugins as { id, name, week }, i (id)}
			<li class="absolute inset-x-0 flex items-center" style="top:{(i / LAST) * 100}%;height:{100 / LAST}%">
				<KeyToggle
					class="h-full"
					label="{name} on the chart"
					shape="dot"
					tone={LINE_COLORS[i].fill}
					shown={!hidden.has(id)}
					on:click={() => (hidden = toggled(hidden, id))}
				/>
				<a
					href="/plugins/{id}"
					class="flex h-full min-w-0 flex-1 items-center rounded-md pr-1 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
					on:pointerenter={() => point(id)}
					on:pointerleave={() => point(null)}
					on:focus={() => point(id)}
					on:blur={() => point(null)}
				>
					<span class="min-w-0 leading-tight">
						<span class="text-link block truncate font-semibold">{name}</span>
						<span class="block text-xs tabular-nums text-muted-foreground">{formatCount(week)}</span>
					</span>
				</a>
			</li>
		{/each}
	</ol>
</div>
