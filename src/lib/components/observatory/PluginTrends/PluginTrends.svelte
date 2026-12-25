<script lang="ts">
	// Compares plugins over a period the reader picks. The period also decides which plugins are
	// shown, unless `picked` lists some.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onMount } from 'svelte';
	import { askedOf, listHidden, pickFrom, readHidden } from '$lib/share';
	import {
		RANGES,
		RANGE_DAYS,
		RANGE_LENGTHS,
		isByWeek,
		lineDays,
		lineValues,
		runningValues,
		sumRange,
		toDate,
		toDay,
		uncountedDays,
		type Period,
		type Range
	} from '$lib/downloads/series';
	import type { TrendPlugin, Trends } from '$lib/downloads/trends';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import { compareText, dayCount } from '$lib/downloads/change';
	import { dateTicks, formatCount, longDate, shortDate, valueTicks } from '$lib/downloads/axis';
	import { DIP, DIP_NOTE, countNotes, keptNotes } from '$lib/downloads/notes';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import ChartKey, { toggled } from '$lib/downloads/ChartKey.svelte';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import KeyToggle from '$lib/downloads/KeyToggle.svelte';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';

	export let trends: Trends;
	export let title: string;
	/** 1 where the chart is what the page is about */
	export let level: 1 | 2 = 2;
	/** What the plugins are a share of, such as "all plugins" */
	export let shareOf: string;
	/** Color index for each plugin id */
	export let colors: Map<string, number>;
	/** Plugins the reader chose, in place of the leaders */
	export let picked: TrendPlugin[] | null = null;
	export let range: Range = 'year';
	/** Off where the page already explains what the numbers count */
	export let explain = true;

	const PERIODS: Record<Range, string> = {
		week: 'in the last 7 days',
		month: 'in the last 30 days',
		quarter: 'in the last 3 months',
		half: 'in the last 6 months',
		year: 'in the last 12 months',
		all: 'of all time'
	};

	onMount(() => {
		const asked = askedOf('trends');
		range = pickFrom(RANGES, asked?.period) ?? range;
		measure = pickFrom(['downloads', 'running', 'share'], asked?.measure) ?? measure;
		hidden = readHidden(asked);
	});

	let measure: 'downloads' | 'running' | 'share' = 'downloads';
	let hovered: number | null = null;
	/** The line pointed at in the list, and the one pointed at in the chart */
	let focused: string | null = null;
	let pointed: string | null = null;
	$: lit = focused ?? pointed;
	/** The plugins that the reader switched off in the key */
	let hidden = new Set<string>();

	$: showShare = measure === 'share';
	$: running = measure === 'running';
	$: byWeek = isByWeek(range);
	$: byId = new Map(trends.plugins.map((plugin) => [plugin.id, plugin]));
	$: shown = picked ?? trends.leaders[range].map((id) => byId.get(id)!);
	$: length = range === 'all' ? '' : RANGE_LENGTHS[range];
	// The changes beside the chart are against the period before, so the chart starts with it. A
	// running total starts at zero, so it can't.
	$: showBefore =
		range !== 'all' && !running && shown.some(({ series }) => series.compared[range as Period]);
	$: days = lineDays(
		range,
		trends.end,
		Math.max(1, ...(range === 'all' ? shown.map(({ series }) => series.weekly.length) : [])),
		showBefore ? 2 : 1
	);
	$: half = days.length / 2;
	$: allValues = lineValues(trends.all, range, days.length);
	$: allSum = sumRange({ ...trends.all, end: trends.end } as TrendPlugin['series'], range).value;

	$: lines = shown
		.map(({ id, name, series }) => {
			const counts = (running ? runningValues : lineValues)(series, range, days.length);
			const sum = sumRange(series, range);
			const jumps = series.steps.filter(({ change }) => change > 0).map(({ date }) => toDay(date));
			return {
				id,
				name,
				series,
				sum,
				color: LINE_COLORS[colors.get(id) ?? 0],
				values: showShare
					? counts.map((value, i) =>
							value === null || !allValues[i] ? null : (value / allValues[i]!) * 100
						)
					: counts,
				// Points whose count includes a one-day jump, which would flatten every other line
				cut: days.map((day) => {
					const to = toDay(day);
					if (running) return false;
					return jumps.some((jump) => jump <= to && jump > to - (range === 'week' ? 1 : 7));
				})
			};
		})
		.sort((a, b) => (b.sum.value ?? 0) - (a.sum.value ?? 0));

	$: drawn = lines.filter(({ id }) => !hidden.has(id));
	$: max =
		Math.max(
			showShare ? 0.1 : 1,
			...drawn.flatMap(({ values, cut }) => values.map((value, i) => (cut[i] ? 0 : (value ?? 0))))
		) * 1.05;
	$: dates = dateTicks(days[0], trends.end).map((tick) => ({
		...tick,
		position:
			((toDay(tick.date) - toDay(days[0])) / Math.max(1, toDay(trends.end) - toDay(days[0]))) *
				(days.length - 1) +
			0.5
	}));

	$: from = toDate(toDay(days[0]) - (range === 'week' || (running && !byWeek) ? 0 : 6));
	$: points = range === 'week' ? ('day' as const) : isAverage(range) ? ('average' as const) : ('week' as const);
	$: notes = [
		range === 'all' ? keptNotes(lines) : null,
		...lines.flatMap(({ name, series }) => countNotes(name, series, from, trends.end, points).slice(-1))
	].filter((note) => note !== null);
	$: leader = lines[0];

	/** `bridge` draws straight across unknown days instead of leaving a gap */
	function path(values: Array<number | null>, max: number, bridge: boolean): string {
		let drawing = false;
		let d = '';
		values.forEach((value, i) => {
			if (value === null) {
				drawing &&= bridge;
				return;
			}
			d += `${drawing ? 'L' : 'M'}${i + 0.5} ${(max - value).toFixed(3)}`;
			drawing = true;
		});
		return d;
	}

	const isAverage = (range: Range) => range === 'month' || range === 'quarter';

	function units(measure: string, range: Range, shareOf: string, from: string): string {
		if (measure === 'running')
			return range === 'all' ? 'Downloads since each plugin appeared' : `Downloads added up since ${longDate(from)}`;
		if (measure === 'share') return `Share of downloads across ${shareOf}, by ${range === 'week' ? 'day' : 'week'}`;
		if (isAverage(range)) return 'Downloads a day, averaged over seven days';
		return `Downloads, by ${range === 'week' ? 'day' : 'week'}`;
	}

	const formatShare = (value: number) => `${value.toFixed(value < 10 ? 1 : 0)}%`;
	const formatValue = (value: number | null, share: boolean) =>
		value === null ? 'No count' : share ? formatShare(value) : formatCount(Math.round(value));

	function listValue({ value }: (typeof lines)[number]['sum'], share: boolean, all: number | null) {
		if (value === null) return 'Unknown';
		return share && all ? formatShare((value / all) * 100) : formatCount(value);
	}

	/** What stands under a plugin's number: its change, or why there is none */
	function change({ series, sum }: (typeof lines)[number], range: Range): string | null {
		if (range === 'all' || sum.value === null) return null;
		const text = compareText(sum.compared, range === 'week' || range === 'month');
		if (text) return text;
		if (toDay(series.end) - toDay(series.start) < 2 * RANGE_DAYS[range])
			return `counted since ${shortDate(series.start)}`;
		const missed = range === 'week' ? uncountedDays(series) : 0;
		return missed ? `${dayCount(missed)} not counted` : null;
	}
</script>

<section aria-labelledby="trends-title">
	<div class="flex items-start justify-between gap-4">
		<svelte:element
			this={`h${level}`}
			id="trends-title"
			class={level === 1 ? 'text-balance text-3xl font-semibold tracking-tight sm:text-4xl' : 'text-2xl font-semibold tracking-tight'}
			>{title}</svelte:element
		>
		<ShareButton
			chart="trends"
			choice={{
				measure: measure === 'downloads' ? undefined : measure,
				period: range,
				with: picked?.map(({ id }) => id).join(','),
				hide: listHidden(hidden)
			}}
		/>
	</div>
	<p class="mt-1 text-muted-foreground">
		{#if picked}
			Showing the plugins you picked in the table.
			<button
				type="button"
				class="underline underline-offset-4 hover:text-foreground"
				on:click={() => (picked = null)}>Show the most downloaded again</button
			>
		{:else if leader?.sum.value}
			{leader.name} is the most downloaded {PERIODS[range]}, with {formatCount(leader.sum.value)} downloads.
		{/if}
	</p>

	<div class="mt-5 flex flex-wrap items-center justify-between gap-3">
		<SegmentedControl
			label="What to show"
			options={[
				{ value: 'downloads', label: byWeek ? 'Per week' : 'Per day' },
				{ value: 'running', label: 'Running total' },
				{ value: 'share', label: 'Share' }
			]}
			bind:value={measure}
		/>
		<RangePicker ranges={RANGES} bind:value={range} />
	</div>

	<div class="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_19rem]">
		<div class="min-w-0">
			<ChartKey
				class="mb-3"
				items={lines.map(({ id, name, color }) => ({
					id,
					label: name,
					shape: 'line',
					tone: color.fill
				}))}
				bind:hidden
			/>
			<ChartFrame
				label="Line chart of {running ? 'the running total of downloads' : 'downloads'} {PERIODS[range]}{showBefore ? ` and the ${length} before` : ''} for {drawn
					.map(({ name }) => name)
					.join(', ')}. The list beside it gives each plugin's number."
				count={days.length}
				{max}
				valueLines={showShare ? valueTicks(max, 0.1) : valueTicks(max)}
				format={showShare ? (value) => `${value}%` : undefined}
				unit={units(measure, range, shareOf, from)}
				{dates}
				split={showBefore ? half : null}
				spots={(index) =>
					drawn.flatMap(({ id, name, values, color }) => {
						const value = values[index];
						return value == null || value > max ? [] : [{ id, name, value, fill: color.fill }];
					})}
				bind:hovered
				bind:pointed
			>
				{#each drawn as { id, values, color } (id)}
					<path
						d={path(values, max, range === 'week')}
						fill="none"
						stroke-width={lit === id ? 3.5 : 2}
						stroke-linejoin="round"
						stroke-linecap="round"
						vector-effect="non-scaling-stroke"
						class="{color.stroke} transition-[stroke-opacity] {lit && lit !== id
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
					<p>
						{running
							? `By ${longDate(days[index])}`
							: range === 'week'
							? longDate(days[index])
							: `${isAverage(range) && !showShare ? 'Daily average, week' : 'Week'} to ${shortDate(days[index])}`}
					</p>
					<LineRows
						{pointed}
						rows={[...drawn]
							.filter(({ values, series }) => values[index] != null || days[index] > series.start)
							.sort((a, b) => (b.values[index] ?? -1) - (a.values[index] ?? -1))
							.map(({ id, name, color, values }) => ({
								id,
								name,
								fill: color.fill,
								value: formatValue(values[index], showShare)
							}))}
					/>
				</svelte:fragment>
				<div slot="above">
					{#if showBefore}
						<div class="grid grid-cols-2 text-center text-xs" aria-hidden="true">
							<span class="py-1 text-muted-foreground">The {length} before</span>
							<span class="py-1 font-medium">Last {length}</span>
						</div>
					{/if}
				</div>
				<div slot="beneath" class="border-t border-foreground/40"></div>
			</ChartFrame>
		</div>

		<ol class="self-start text-sm">
			{#each lines as line (line.id)}
				{@const { id, name, sum, color } = line}
				{@const trend = change(line, range)}
				<li
					class="relative flex items-baseline gap-3 rounded-md border-b border-border/60 px-2 py-2.5 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40 {pointed ===
					id
						? 'bg-emerald-50 dark:bg-emerald-950/40'
						: ''}"
					on:pointerenter={() => (focused = id)}
					on:pointerleave={() => (focused = null)}
				>
					<KeyToggle
						class="-my-2.5 -ml-1.5 self-center"
						label="{name} on the chart"
						shape="line"
						tone={color.fill}
						shown={!hidden.has(id)}
						on:click={() => (hidden = toggled(hidden, id))}
					/>
					<a
						href="/plugins/{id}"
						class="text-link min-w-0 flex-1 truncate font-medium after:absolute after:inset-0"
						on:focus={() => (focused = id)}
						on:blur={() => (focused = null)}>{name}</a
					>
					<span class="text-right">
						<span class="font-semibold tabular-nums">{listValue(sum, showShare, allSum)}</span>
						{#if trend && showBefore && !showShare}
							<span class="block text-xs text-muted-foreground">{trend}</span>
						{/if}
					</span>
				</li>
			{/each}
			{#if showBefore && !showShare}
				<li class="list-none pt-2 text-xs text-muted-foreground">
					The numbers are for the last {length}, and the changes are against the {length} before. {#if lines.some(({ sum }) => sum.compared?.skipped)}A
						day that Obsidian didn't count properly is left out of the change in both periods.{/if}
				</li>
			{/if}
		</ol>
	</div>

	<div class="mt-4 space-y-1 text-sm text-muted-foreground">
		{#if explain}
			<p>
				Obsidian counts updates as downloads, so a plugin that releases often climbs higher than one that
				doesn't. The numbers run through {longDate(trends.end)}.
			</p>
		{/if}
		{#if from <= DIP.from}
			<p>{DIP_NOTE}</p>
		{/if}
		{#each notes as note (note)}
			<p>{note}</p>
		{/each}
	</div>
</section>
