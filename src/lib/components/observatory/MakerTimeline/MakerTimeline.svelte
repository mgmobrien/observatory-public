<script lang="ts">
	// One row for each of a maker's plugins on a shared time axis: downloads a week, and a mark for
	// each week with a new version. Pointing at a week reads it in every row at once.
	import { dateTicks, formatCount, longDate, shortDate } from '$lib/downloads/axis';
	import ChartKey, { type KeyItem } from '$lib/downloads/ChartKey.svelte';
	import { DIP, DIP_NOTE } from '$lib/downloads/notes';
	import { RANGE_DAYS, toDate, toDay, type Period, type Range } from '$lib/downloads/series';
	import { nearest } from '$lib/downloads/pointing';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import { onMount } from 'svelte';
	import { askedOf, listHidden, pickFrom, readHidden, type ShareChoice } from '$lib/share';
	import type { MakerPlugin } from '$lib/makers';

	export let name: string;
	export let plugins: MakerPlugin[];
	export let dataDate: string;

	/** Rows shown before someone asks for the rest */
	const FIRST_ROWS = 10;
	/** With fewer weeks than this, a young plugin's bars would be as wide as the page */
	const FEWEST_WEEKS = 26;
	const WEEKS_IN_YEAR = 52;
	const HEIGHT = 100;
	const NAMED_VERSIONS = 3;

	let hovered: number | null = null;
	let showAll = false;
	/** What the reader switched off in the key */
	let hidden = new Set<string>();

	$: longest = Math.max(FEWEST_WEEKS, ...plugins.map(({ weekly }) => weekly.length));
	// Opens on the past year when most of the plugins are younger, because one old plugin would
	// squeeze all the others into the last corner of the chart
	const young = plugins.filter(({ weekly }) => weekly.length <= WEEKS_IN_YEAR).length;
	$: ranges = (['quarter', 'half', 'year', 'all'] as Range[]).filter(
		(value) => value === 'all' || RANGE_DAYS[value as Period] / 7 < longest
	);
	// When no plugin is older than a year, all time is the shorter of the two, and the year isn't offered
	let range: Range =
		young * 2 > plugins.length && plugins.some(({ weekly }) => weekly.length > WEEKS_IN_YEAR) ? 'year' : 'all';
	const opening = range;
	/** What a link to this chart carries */
	export let choice: ShareChoice = {};
	$: choice = { period: range === opening ? undefined : range, hide: listHidden(hidden) };
	onMount(() => {
		const asked = askedOf('timeline');
		range = pickFrom(ranges, asked?.period) ?? range;
		hidden = readHidden(asked);
	});
	$: count = range === 'all' ? longest : Math.min(RANGE_DAYS[range as Period] / 7, longest);
	$: weekEnd = (index: number) => toDate(toDay(dataDate) - 7 * (count - 1 - index));
	$: start = toDate(toDay(dataDate) - 7 * count + 1);
	$: ticks = dateTicks(start, dataDate).map((tick) => ({
		...tick,
		left: ((toDay(tick.date) - toDay(start)) / (7 * count)) * 100
	}));
	$: showDip = start <= DIP.from;

	$: rows = plugins.map((plugin) => {
		const weekly = plugin.weekly.slice(-count);
		const offset = count - weekly.length;
		const cut = plugin.weekly.length - weekly.length;
		const jumps = new Set(plugin.jumps.map((week) => week - cut));
		const max = Math.max(1, ...weekly.map((value, w) => (jumps.has(w) ? 0 : (value ?? 0))));
		return {
			...plugin,
			weekly,
			offset,
			area: areaPath(weekly, offset, max),
			baseline: baselinePath(weekly, offset),
			marks: plugin.releases
				.map(([weeksAgo, versions]) => ({ index: count - 1 - weeksAgo, versions }))
				.filter(({ index }) => index >= 0)
		};
	});

	/** Steps, one a week, with a break where the count is unknown */
	function areaPath(weekly: Array<number | null>, offset: number, max: number): string {
		let path = '';
		let open = false;
		weekly.forEach((value, w) => {
			const x = offset + w;
			if (value === null) {
				if (open) path += `V${HEIGHT}Z`;
				open = false;
				return;
			}
			const y = +(HEIGHT - (Math.min(value, max) / max) * HEIGHT).toFixed(1);
			path += open ? `V${y}` : `M${x} ${HEIGHT}V${y}`;
			path += `H${x + 1}`;
			open = true;
		});
		return open ? `${path}V${HEIGHT}Z` : path;
	}

	/** Only under weeks with a count, so that a week before the plugin existed doesn't look like zero */
	const baselinePath = (weekly: Array<number | null>, offset: number) =>
		weekly.map((value, w) => (value === null ? '' : `M${offset + w} ${HEIGHT}h1`)).join('');

	function pointAt(event: PointerEvent & { currentTarget: HTMLElement }) {
		const plot = event.currentTarget.querySelector('[data-plot]');
		if (!plot) return;
		const { left, width } = plot.getBoundingClientRect();
		// The marks are too thin to hit, so their strip reads the nearest one
		const strip = (event.target as Element).closest<HTMLElement>('[data-marks]');
		const marks = strip && rows[Number(strip.dataset.marks)].marks.map(({ index }) => index);
		if (marks?.length && !hidden.has('versions')) {
			const sorted = [...marks].sort((a, b) => a - b);
			const at = sorted.map((index) => (index + 0.5) / count);
			hovered = sorted[nearest(at, (event.clientX - left) / width)];
			return;
		}
		const index = Math.floor(((event.clientX - left) / width) * count);
		hovered = index >= 0 && index < count ? index : null;
	}

	/** A finger always leaves, so a tapped week stays until something else is tapped */
	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') hovered = null;
	}

	function moveByKey(event: KeyboardEvent) {
		if (event.key === 'Escape') hovered = null;
		const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (!step || event.target !== event.currentTarget) return;
		event.preventDefault();
		hovered = Math.min(count - 1, Math.max(0, (hovered ?? count) + step));
	}

	function valueAt({ weekly, offset, week }: (typeof rows)[number], index: number | null) {
		if (index === null) return week === null ? 'No count' : formatCount(week);
		if (index < offset) return '–';
		const value = weekly[index - offset];
		return value === null ? 'No count' : formatCount(value);
	}

	function versionsAt({ marks }: (typeof rows)[number], index: number | null): string {
		const versions = marks.find((mark) => mark.index === index)?.versions;
		if (!versions) return '';
		const more = versions.length - NAMED_VERSIONS;
		return `New: ${versions.slice(-NAMED_VERSIONS).join(', ')}${more > 0 ? ` and ${more} more` : ''}`;
	}

	$: key = [
		{ id: 'downloads', fixed: true, label: 'Weekly downloads', shape: 'bar', tone: 'bg-[#257de0] dark:bg-[#338ced]' },
		rows.some(({ marks }) => marks.length) && {
			id: 'versions',
			label: 'New version',
			shape: 'tick',
			tone: 'bg-orange-500'
		}
	].filter(Boolean) as KeyItem[];

	const monthYear = (date: string) =>
		new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
</script>

{#if ranges.length > 1}
	<div class="mb-4 mt-4">
		<RangePicker {ranges} bind:value={range} />
	</div>
{/if}
<div class="mb-4 mt-4 space-y-1">
	<ChartKey items={key} bind:hidden />
	{#if rows.length > 1}
		<p class="text-sm text-muted-foreground">
			Every row has its own scale, so compare the numbers and not the heights.
		</p>
	{/if}
</div>
<!-- svelte-ignore a11y-no-noninteractive-tabindex a11y-no-noninteractive-element-interactions -->
<div
	class="touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-ring"
	role="group"
	tabindex="0"
	aria-label="Weekly downloads of {name}'s plugins, {longDate(start)} to {longDate(
		dataDate
	)}. Use the arrow keys to read single weeks."
	on:pointermove={pointAt}
	on:pointerdown={pointAt}
	on:pointerleave={leave}
	on:blur={() => (hovered = null)}
	on:keydown={moveByKey}
>
	<p class="mb-2 text-right text-sm font-medium" aria-live="polite" data-testid="timeline-week">
		{hovered === null ? 'Downloads this week' : `Downloads in the week to ${shortDate(weekEnd(hovered))}`}
	</p>
	<ul>
		{#each rows as row, i (row.id)}
			<li
				class="{i >= FIRST_ROWS && !showAll ? 'hidden' : 'grid'} grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-3 border-t py-5 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_7.5rem]"
			>
				<div class="min-w-0">
					<h3 class="break-words font-semibold">
						<a class="text-link" href="/plugins/{row.id}">{row.name}</a>
					</h3>
					<p class="line-clamp-2 break-words text-sm">{row.description}</p>
					<p class="mt-1 text-xs text-muted-foreground">
						{#if row.category}<a class="text-link" href="/categories/{row.category.id}">{row.category.name}</a
							>{/if}{#if row.earlierAuthor}{row.category ? ' · ' : ''}Earlier listed under {row.earlierAuthor}{/if}
					</p>
				</div>

				<div
					class="col-span-2 md:col-span-1 md:col-start-2 md:row-start-1"
					data-plot
				>
					<div class="relative h-16 md:h-20">
						<svg
							class="absolute inset-0 h-full w-full"
							viewBox="0 0 {count} {HEIGHT}"
							preserveAspectRatio="none"
							aria-hidden="true"
						>
							<path d={row.area} class="fill-[#257de0] dark:fill-[#338ced]" />
							<path
								d={row.baseline}
								fill="none"
								stroke-width="2"
								vector-effect="non-scaling-stroke"
								class="stroke-foreground/50"
							/>
							{#if hovered !== null}
								<rect x={hovered} y="0" width="1" height={HEIGHT} class="fill-foreground/50" />
							{/if}
						</svg>
					</div>
					<div class="relative h-5" aria-hidden="true" data-marks={i}>
						{#each hidden.has('versions') ? [] : row.marks as { index } (index)}
							<span
								class="absolute top-1 h-3 -translate-x-1/2 rounded-full {index === hovered
									? 'w-1 bg-foreground'
									: 'w-[2px] bg-orange-500'}"
								style="left: {((index + 0.5) / count) * 100}%"
							></span>
						{/each}
					</div>
				</div>

				<div class="col-start-2 row-start-1 text-right md:col-start-3">
					<p class="text-xl font-semibold tabular-nums" data-testid="timeline-value">
						{valueAt(row, hovered)}
					</p>
					<p class="mt-0.5 max-w-[7.5rem] break-words text-xs text-muted-foreground">
						{#if hovered !== null}
							Week to {shortDate(weekEnd(hovered))}
							{#if versionsAt(row, hovered)}<span class="block">{versionsAt(row, hovered)}</span>{/if}
						{:else if row.total !== null}
							{formatCount(row.total)} in total
						{/if}
					</p>
				</div>

				<p class="col-span-2 text-xs text-muted-foreground md:col-start-2 md:-mt-2">
					{#if row.latest}
						Latest version
						<a
							class="text-link"
							rel="nofollow"
							href="https://github.com/{row.repo}/releases/tag/{encodeURIComponent(row.latest[0])}"
							>{row.latest[0]}</a
						>, seen {shortDate(row.latest[1])}
						·
					{/if}
					<a class="text-link" rel="nofollow" href="https://github.com/{row.repo}">Code on GitHub</a
					>{#if row.archived}, archived{:else if row.pushedAt}, last worked on in {monthYear(
							row.pushedAt
						)}{/if}{#if row.stars}, {formatCount(row.stars)} {row.stars === 1 ? 'star' : 'stars'}{/if}
				</p>
			</li>
		{/each}
	</ul>
	<div class="grid border-t pt-1 md:grid-cols-[17rem_minmax(0,1fr)_7.5rem] md:gap-x-6">
		<div class="relative h-5 text-xs text-muted-foreground md:col-start-2" aria-hidden="true">
			{#each ticks as { date, label, left } (date)}
				<span
					class="absolute whitespace-nowrap"
					style={left > 94 ? 'right: 0' : left < 4 ? 'left: 0' : `left: ${left}%; transform: translateX(-50%)`}
					>{label}</span
				>
			{/each}
		</div>
	</div>
</div>
{#if rows.length > FIRST_ROWS && !showAll}
	<button class="link-button mt-3" on:click={() => (showAll = true)}>Show all {rows.length} plugins</button>
{/if}
<div class="mt-4 max-w-3xl space-y-1 text-sm text-muted-foreground">
	<p>
		Obsidian counts updates as downloads, so a new version often brings a wave of them.
		A gap means there was no count.
	</p>
	{#if showDip}<p>{DIP_NOTE}</p>{/if}
</div>
