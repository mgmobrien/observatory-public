<script lang="ts">
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onMount, tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import {
		RANGE_LENGTHS,
		availableRanges,
		buckets,
		bucketsBefore,
		sumRange,
		toDate,
		toDay,
		type Bucket,
		type DownloadSeries,
		type Range
	} from '$lib/downloads/series';
	import { dateTicks, formatCount, longDate, shortDate, valueTicks } from '$lib/downloads/axis';
	import { DIP, DIP_NOTE, countNotes, keptNote } from '$lib/downloads/notes';
	import { compareText, dayCount } from '$lib/downloads/change';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import ChartKey, { type KeyItem } from '$lib/downloads/ChartKey.svelte';
	import { pointing } from '$lib/downloads/pointing';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { readWeekLink } from '$lib/downloads/week-link';
	import { askedOf, listHidden, pickFrom, readHidden } from '$lib/share';
	import { versionUrl } from '$lib/versions';
	import type { PluginPageData } from '$lib/page-data';

	export let name: string;
	export let series: DownloadSeries;
	/** Everything downloaded by the end of each week in `series.weekly` */
	export let totals: number[];
	/** [version, first seen date], oldest first */
	export let versions: Array<[string, string]>;
	/** Where each version's notes are. Missing until the plugin's releases have been collected. */
	export let onGitHub: Omit<NonNullable<PluginPageData['releases']>, 'published' | 'early'> | undefined = undefined;
	/** Off where the chart of versions below draws the total */
	export let runningTotal = true;
	export let id: string;
	/** The day the site's data runs through. Counts can stop earlier for a departed plugin. */
	export let dataDate: string;
	/** Leads versions to their release notes on GitHub until `onGitHub` is known */
	export let repo: string | undefined = undefined;

	/** Brings the chart onto the page where it can be out of sight */
	export let reveal: () => void = () => {};

	const BAR_WIDTH = 0.8;
	/** Fewer days than this make a chart of one or two huge blocks */
	const FEWEST_DAYS = 3;

	let measure: 'downloads' | 'total' = 'downloads';
	let hovered: number | null = null;
	let pinned: number | null = null;
	let section: HTMLElement;
	let list: HTMLDetailsElement;
	/** Versions that were just picked in the chart */
	let marked: string[] = [];

	$: ranges = availableRanges(series);
	let range: Range = availableRanges(series).includes('year') ? 'year' : 'all';

	$: enough = toDay(series.end) - toDay(series.start) >= FEWEST_DAYS;
	/** What the reader switched off in the key */
	let hidden = new Set<string>();
	$: showTotal = measure === 'total';
	$: seenOn = new Map(versions);
	$: shownRange = showTotal ? 'all' : range;
	$: bars = showTotal ? totalBars(series, totals) : buckets(series, range);
	/** The period before, which the change in the headline is against */
	$: before = showTotal ? [] : bucketsBefore(series, range);
	$: byDay = bars.length > 0 && bars.every(({ from, to }) => from === to);
	$: from = bars[0]?.from ?? series.end;

	function totalBars({ start, end }: DownloadSeries, totals: number[]): Bucket[] {
		return totals.map((value, i) => {
			const to = toDay(end) - 7 * (totals.length - 1 - i);
			return {
				from: toDate(Math.max(toDay(start) + 1, to - 6)),
				to: toDate(to),
				value,
				estimated: false
			};
		});
	}

	// A one-day jump in the total would flatten every other bar, so it doesn't set the scale
	$: jumps = showTotal ? [] : series.steps.filter(({ change }) => change > 0);
	$: cut = bars.map((bar) => jumps.some(({ date }) => date >= bar.from && date <= bar.to));
	$: cutBefore = before.map((bar) => jumps.some(({ date }) => date >= bar.from && date <= bar.to));
	$: max =
		Math.max(
			1,
			...bars.map(({ value }, i) => (cut[i] ? 0 : (value ?? 0))),
			...(hidden.has('before') ? [] : before).map(({ value }, i) => (cutBefore[i] ? 0 : (value ?? 0)))
		) *
		(cut.includes(true) ? 1.15 : 1.05);

	/** Left open where a week or day wasn't counted */
	$: lineBefore = before
		.map(({ value }, i) =>
			value === null
				? ''
				: `${i && before[i - 1].value !== null ? 'L' : 'M'}${i + 0.5} ${max - Math.min(max, value)}`
		)
		.join('');

	$: estimated = bars.some((bar) => bar.estimated);
	$: key = [
		releases.length && { id: 'versions', label: 'New version', shape: 'tick', tone: 'bg-orange-500' },
		lineBefore &&
			shownRange !== 'all' && {
				id: 'before',
				label: `The ${RANGE_LENGTHS[shownRange]} before`,
				shape: 'line',
				tone: 'bg-zinc-500 dark:bg-zinc-300'
			},
		(estimated || cut.includes(true)) && {
			id: 'lighter',
			fixed: true,
			label: !cut.includes(true) ? 'Estimated' : estimated ? 'Estimated or cut off' : 'Cut off',
			shape: 'bar',
			tone: 'bg-emerald-600/40 dark:bg-emerald-500/40'
		},
	].filter(Boolean) as KeyItem[];

	const indexOf = (date: string, bars: Bucket[]) =>
		bars.findIndex((bar) => date >= bar.from && date <= bar.to);
	$: dates = dateTicks(from, series.end).map((tick) => ({
		...tick,
		position: Math.max(0, indexOf(tick.date, bars)) + 0.5
	}));

	$: releases = versions
		.map(([version, date]) => ({ version, date, index: indexOf(date, bars) }))
		.filter(({ index }) => index >= 0);
	$: releaseDays = [...new Set(releases.map(({ index }) => index))];
	const releasesIn = (index: number, all: typeof releases) =>
		all.filter((release) => release.index === index).map(({ version }) => version);

	$: showDip = !showTotal && from <= DIP.from && series.end >= DIP.to;

	// A marked bar belongs to the period it was marked in
	$: unpin(shownRange, showTotal);
	const unpin = (..._: unknown[]) => (pinned = null);

	$: sum = sumRange(series, shownRange);
	$: headline = describe(sum, shownRange);
	$: notes = [
		shownRange === 'all' ? keptNote(name, series) : null,
		...countNotes(name, series, from, series.end, byDay ? 'day' : 'week')
	].filter((note) => note !== null);

	function describe({ value, compared }: typeof sum, range: Range): string {
		if (range === 'all')
			return `downloads in total, counted since ${longDate(series.start)}${series.kept ? ', including versions Obsidian no longer counts' : ''}`;
		const period = RANGE_LENGTHS[range];
		const when =
			series.end === dataDate
				? `in the last ${period}`
				: `in the ${period} to ${longDate(series.end)}`;
		const change = compareText(compared, false);
		if (!change || value === null) return `downloads ${when}`;
		if (change === 'about the same') return `downloads ${when}, about the same as in the ${period} before`;
		return compared!.skipped
			? `downloads ${when}, ${change} on the ${period} before`
			: `downloads ${when}, ${change} in the ${period} before`;
	}

	const notesUrl = (version: string) => versionUrl(id, version, onGitHub, repo);

	/** Marks a day's bar, or that of its week, and brings the chart into view */
	async function show(date: string) {
		reveal();
		measure = 'downloads';
		range = ranges.includes('year') && toDay(series.end) - toDay(date) < 364 ? 'year' : 'all';
		await tick();
		const index = indexOf(date, bars);
		if (index < 0) return;
		pinned = index;
		scrollTo(section, 'start');
	}

	const scrollTo = (node: Element | undefined, block: ScrollLogicalPosition) =>
		node?.scrollIntoView({
			block,
			behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
		});

	onMount(() => {
		const asked = askedOf('downloads');
		range = pickFrom(ranges, asked?.period) ?? range;
		if (runningTotal) measure = pickFrom(['downloads', 'total'], asked?.measure) ?? measure;
		hidden = readHidden(asked);
	});

	afterNavigate(({ to }) => {
		const date = readWeekLink(to?.url.hash ?? '');
		// The router first moves to the top of a new page
		if (date) requestAnimationFrame(() => show(date));
	});

	/** `afterNavigate` doesn't run for links within a page */
	function follow(event: MouseEvent) {
		// These open the link in a new tab or window, or save it
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = (event.target as Element).closest?.('a');
		const date = link?.pathname === location.pathname && readWeekLink(link.hash);
		if (date) show(date);
	}

	async function showVersions(index: number) {
		marked = releasesIn(index, releases);
		list.open = true;
		await tick();
		scrollTo(list.querySelector('[data-marked]') ?? undefined, 'center');
	}

	const barDates = ({ from, to }: Bucket) =>
		from === to ? longDate(from) : `${shortDate(from)} to ${shortDate(to)}`;
</script>

<svelte:window on:click={follow} />

<section aria-labelledby="downloads-title" class="scroll-mt-20" bind:this={section}>
	<div class="flex items-start justify-between gap-4">
		<h2 id="downloads-title" class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
			<span
				class="text-2xl font-semibold tracking-tight"
				>{sum.value === null ? 'Unknown' : formatCount(sum.value)}</span
			>
			<span class="text-base text-muted-foreground">{headline}</span>
		</h2>
		{#if enough}<div class="flex shrink-0">
			<HelpTip><span class="block space-y-2">
			{#if lineBefore && shownRange !== 'all' && !hidden.has('before')}
				<p>
					The gray line is the {RANGE_LENGTHS[shownRange]} before, {byDay ? 'day by day' : 'week by week'}.
					{#if sum.compared?.skipped}
						The change leaves out {dayCount(sum.compared.skipped)} that Obsidian didn't count properly in one of the
						two periods.
					{/if}
				</p>
			{/if}
			{#if releases.length}
				<p>
					{releases.length === 1
						? 'One version was'
						: `${formatCount(releases.length)} versions were`} released in this period. Obsidian counts updates
					as downloads, so a new version often brings a wave of them.
				</p>
			{/if}
			{#if bars.some(({ counted }) => counted)}
				<p>
					Obsidian missed some days in the lighter weeks, so they are estimated from the days it did count.
				</p>
			{/if}
			{#if showDip}
				<p>
					{DIP_NOTE}
				</p>
			{/if}
			{#each notes as note (note)}
				<p>{note}</p>
			{/each}
			</span></HelpTip>
			<ShareButton chart="downloads" choice={{
					measure: showTotal ? measure : undefined,
					period: showTotal ? undefined : shownRange,
					hide: listHidden(hidden)
				}} />
		</div>{/if}
	</div>

	{#if bars.length && !enough}
		<p class="mt-3 text-muted-foreground">A chart will appear here after a few more days of counts.</p>
	{:else if bars.length}
		<div class="mt-5 flex flex-wrap items-center justify-between gap-3">
			{#if runningTotal}
				<SegmentedControl
					label="What to show"
					options={[
						{ value: 'downloads', label: 'Downloads' },
						{ value: 'total', label: 'Running total' }
					]}
					bind:value={measure}
				/>
			{/if}
			{#if !showTotal && ranges.length > 1}
				<RangePicker {ranges} bind:value={range} />
			{/if}
		</div>

		{#if key.length}<ChartKey items={key} bind:hidden class="mt-5" />{/if}
		<div class={key.length ? 'mt-3' : 'mt-6'}>
			<ChartFrame
				label="{showTotal
					? `${name}'s total downloads at the end of each week`
					: `${name}'s downloads per ${byDay ? 'day' : 'week'}`}, {longDate(from)} to {longDate(
					series.end
				)}. {formatCount(sum.value ?? 0)} {headline}. Use the arrow keys to read single values."
				count={bars.length}
				{max}
				valueLines={valueTicks(max)}
				unit={showTotal ? 'Total downloads' : byDay ? 'Daily downloads' : 'Weekly downloads'}
				{dates}
				choose={showVersions}
				choosable={(index) => releaseDays.includes(index)}
				bind:hovered
				bind:pinned
			>
				{#each bars as bar, i (bar.to)}
					{#if bar.value}
						{@const height = Math.min(max, bar.value)}
						<rect
							x={i + (1 - BAR_WIDTH) / 2}
							y={max - height}
							width={BAR_WIDTH}
							{height}
							class={i === (hovered ?? pinned)
								? 'fill-foreground'
								: bar.estimated || cut[i]
									? 'fill-emerald-600/40 dark:fill-emerald-500/40'
									: 'fill-emerald-600 dark:fill-emerald-500'}
						/>
					{/if}
				{/each}
				{#if lineBefore && !hidden.has('before')}
					<path
						d={lineBefore}
						fill="none"
						stroke-width="4"
						stroke-linejoin="round"
						stroke-linecap="round"
						vector-effect="non-scaling-stroke"
						class="stroke-ground/70"
					/>
					<path
						d={lineBefore}
						fill="none"
						stroke-width="1.75"
						stroke-linejoin="round"
						stroke-linecap="round"
						vector-effect="non-scaling-stroke"
						class="stroke-zinc-500 dark:stroke-zinc-300"
					/>
				{/if}
				<svelte:fragment slot="tooltip" let:index>
					{@const bar = bars[index]}
					{@const earlier = before[index]}
					{@const released = releasesIn(index, releases)}
					{#if bar}
						<p class="text-sm font-semibold tabular-nums">
							{bar.value === null ? 'No count' : `${formatCount(bar.counted?.downloads ?? bar.value)} downloads`}
						</p>
						<p>{showTotal ? `By ${longDate(bar.to)}` : barDates(bar)}</p>
						{#if bar.estimated}
							<p class="mt-1">{bar.counted
								? `Counted on ${bar.counted.days} of 7 days. The bar shows about ${formatCount(bar.value ?? 0)} for the whole week.`
								: "Estimated, because Obsidian's count came late"}</p>
						{/if}
						{#if earlier && !hidden.has('before')}
							<p class="mt-1 tabular-nums">
								{earlier.value === null
									? 'No count'
									: `${earlier.counted ? 'About ' : ''}${formatCount(earlier.value)}`} on the gray line, {barDates(
									earlier
								)}
							</p>
						{/if}
						{#if released.length}
							<p class="mt-1">
								New {released.length === 1 ? 'version' : 'versions'}:
							</p>
							{#each released.slice(-3).reverse() as version (version)}
								<p>{version}, first seen {shortDate(seenOn.get(version) ?? bar.to)}</p>
							{/each}
							{#if released.length > 3}<p>and {released.length - 3} more</p>{/if}
							<p class="mt-1 opacity-75">Show {released.length === 1 ? 'it' : 'them'} in the list below</p>
						{/if}
					{/if}
				</svelte:fragment>
				<div
					slot="beneath"
					class="relative h-7 touch-pan-y border-t border-foreground/40 {releaseDays.length
						? 'cursor-pointer'
						: ''}"
					aria-hidden="true"
					data-testid="release-marks"
					use:pointing={{
						// For the pointer only: Enter in the chart does the same
						at: (hidden.has('versions') ? [] : releaseDays).map((index) => (index + 0.5) / bars.length),
						index: hovered !== null && releaseDays.includes(hovered) ? releaseDays.indexOf(hovered) : null,
						read: (mark) => (hovered = mark === null ? null : (releaseDays[mark] ?? null)),
						choose: (mark) => showVersions(releaseDays[mark])
					}}
				>
					{#each hidden.has('versions') ? [] : releaseDays as index (index)}
						<span
							class="absolute top-1.5 h-3.5 w-[3px] -translate-x-1/2 rounded-full {index === hovered
								? 'bg-foreground'
								: 'bg-orange-500'}"
							style="left: {((index + 0.5) / bars.length) * 100}%"
						></span>
					{/each}
				</div>
			</ChartFrame>
		</div>

	{/if}

	{#if versions.length}
		<details class="mt-4 text-sm" bind:this={list}>
			<summary class="cursor-pointer text-muted-foreground hover:text-foreground">
				{versions.length === 1 ? 'The one version' : `All ${formatCount(versions.length)} versions`} we
				have seen
			</summary>
			<ul class="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-3 lg:grid-cols-4">
				{#each [...versions].reverse() as [version, date] (version)}
					<li
						class="flex justify-between gap-3 rounded px-1.5 py-0.5 {marked.includes(version)
							? 'bg-orange-500/20'
							: ''}"
						data-marked={marked.includes(version) || undefined}
					>
						{#if notesUrl(version)}
							<a
								class="text-link truncate"
								href={notesUrl(version)}
								rel={onGitHub?.page ? undefined : 'nofollow'}>{version}</a
							>
						{:else}
							<span class="truncate">{version}</span>
						{/if}
						<time class="shrink-0 text-muted-foreground" datetime={date}>{shortDate(date)}</time>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</section>
