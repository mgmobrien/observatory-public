<script lang="ts">
	// A plugin's growth as one line, colored by the version that was the newest at the time
	import { goto } from '$app/navigation';
	import { onMount, tick } from 'svelte';
	import { dateTicks, formatCount, longDate, shortDate, valueTicks } from '$lib/downloads/axis';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { askedOf, pickFrom, type ShareChoice } from '$lib/share';
	import { RANGE_DAYS, type Range, type TotalStep } from '$lib/downloads/series';
	import {
		bestDetail,
		cutLine,
		dayOf,
		downloadsIn,
		falls,
		findGroup,
		groupsOf,
		readTotals,
		weeklyRate,
		type Stretch,
		type VersionLine
	} from '$lib/version-line';

	export let name: string;
	/** Whether the chart is on the screen, and not behind another view */
	export let visible = true;
	export let line: VersionLine;
	/** Days when the total jumped or fell in a way that downloads don't explain */
	export let steps: TotalStep[];
	/** Why the total is higher than Obsidian's own, when it is */
	export let keptNote: string | null;
	/** Where a version's notes are */
	export let notesUrl: (version: string) => string | undefined;

	/** Shorter ones rarely hold more than one or two versions */
	const RANGES: Range[] = ['quarter', 'half', 'year', 'all'];
	/** Stretches at least this share of the chart's width have room for their name */
	const NAMED = 0.07;

	let measure: 'total' | 'weekly' = 'total';
	let period: Range = 'all';
	/** The group that is being looked at closely */
	let zoomed: Stretch | null = null;
	/** What the reader picked. Otherwise the period decides. */
	let wanted: 'each' | 'groups' | null = null;
	/** What a link to this chart carries */
	export let choice: ShareChoice = {};
	$: choice = {
		view: zoomed ? undefined : (wanted ?? undefined),
		measure: measure === 'total' ? undefined : measure,
		period: zoomed || period === 'all' ? undefined : period,
		at: zoomed?.name
	};
	onMount(() => {
		const asked = askedOf('versions');
		measure = pickFrom(['total', 'weekly'], asked?.measure) ?? measure;
		period = pickFrom(periods, asked?.period) ?? period;
		wanted = pickFrom(['each', 'groups'] as const, asked?.view) ?? wanted;
		zoomed = findGroup(line.versions, last, asked?.at);
	});
	let hovered: number | null = null;
	let picked: Stretch | null = null;
	let key: HTMLElement;

	$: totals = readTotals(line);
	$: last = totals.length - 1;
	$: fell = falls(totals);
	$: weekly = weeklyRate(totals, fell);

	$: periods = RANGES.filter((range) => range === 'all' || last > RANGE_DAYS[range]);
	$: from = zoomed ? zoomed.from : period === 'all' ? 0 : last - RANGE_DAYS[period];
	// The day the next group took over still ends this one's line
	$: to = zoomed ? Math.max(zoomed.to, from + 1) : last;
	$: count = to - from + 1;

	$: best = bestDetail(line.versions, from, last);
	$: groups = groupsOf(line.versions, last);
	$: detail = zoomed || wanted === 'each' ? 'each' : wanted === 'groups' ? groups : best;
	$: inView = (stretch: Stretch) => (stretch.to > from || stretch.to === last) && stretch.from < to + Number(to === last);
	$: every = cutLine(line.versions, 'each', last).filter(inView);
	$: grouped = cutLine(line.versions, groups, last).filter(inView);
	$: canGroup = !zoomed && every.length > 12 && grouped.length > 1;
	// Colors go by position in the whole line, so a version keeps its color in every period
	$: whole = cutLine(line.versions, detail, last);
	$: shown = whole.filter(inView);
	$: colorOf = (stretch: Stretch) =>
		LINE_COLORS[Math.max(0, whole.findIndex(({ name }) => name === stretch.name)) % LINE_COLORS.length];

	// A total that starts in the middle would look flat, so it counts from the first day shown
	$: since = from > 0 ? totals[from] : 0;
	$: values = measure === 'total' ? totals.map((total) => Math.max(0, total - since)) : weekly;
	// A total being restored would press everything else flat
	$: jumps = steps
		.filter(({ change }) => change > 0)
		.map(({ date }) => Math.round((Date.parse(date) - Date.parse(line.start)) / 86_400_000));
	$: max =
		Math.max(
			1,
			...values
				.slice(from, to + 1)
				.map((value, i) =>
					measure === 'weekly' && jumps.some((day) => from + i >= day && from + i < day + 7)
						? 0
						: (value ?? 0)
				)
		) * 1.08;
	$: dates = dateTicks(dayOf(line, from), dayOf(line, to)).map((dateTick) => ({
		...dateTick,
		position:
			(Date.parse(dateTick.date) - Date.parse(dayOf(line, from))) / 86_400_000 + 0.5
	}));

	const at = (day: number, shown: Stretch[]) =>
		shown.find((stretch) => day >= stretch.from && day < stretch.to) ?? shown[shown.length - 1];
	$: pointed = hovered === null ? null : at(from + hovered, shown);
	$: if (pointed) picked = pointed;
	// The newest one until something is pointed at
	$: reading = shown.find(({ name }) => name === (pointed ?? picked)?.name) ?? shown[shown.length - 1];
	$: startOf = (stretch: Stretch) => Math.max(from, stretch.from);
	$: endOf = (stretch: Stretch) => Math.min(to, stretch.to);

	/** One stretch as line and area, broken where nothing is known */
	function draw(stretch: Stretch, values: Array<number | null>, from: number, to: number, max: number) {
		let path = '';
		let area = '';
		let run: string[] = [];
		const first = Math.max(from, stretch.from);
		const end = Math.min(to, stretch.to);
		const close = (day: number) => {
			if (run.length) {
				path += `M${run.join('L')}`;
				const start = run[0].split(' ')[0];
				area += `M${start} ${max}L${run.join('L')}L${day - from + 0.5} ${max}Z`;
			}
			run = [];
		};
		for (let day = first; day <= end; day++) {
			const value = values[day];
			if (value === null) close(day - 1);
			else run.push(`${day - from + 0.5} ${max - Math.min(max, value)}`);
		}
		close(end);
		return { path, area };
	}

	$: skipped = new Set([...fell, ...jumps]);
	$: gained = (stretch: Stretch) => downloadsIn(stretch, totals, skipped);
	/** Large enough to see */
	$: drops = [...fell].filter(
		(day) => day > from && day <= to && totals[day - 1] - totals[day] > 0.02 * totals[last]
	);
	const plural = (n: number, word: string) => `${formatCount(n)} ${word}${n === 1 ? '' : 's'}`;
	$: earned = (stretch: Stretch) =>
		stretch.from === stretch.to ? 'Too new for a count' : `${plural(gained(stretch), 'download')} in that time`;
	const isGroup = (stretch: Stretch, detail: string) => detail !== 'each' && stretch.versions.length > 1;
	const title = (stretch: Stretch) =>
		stretch.versions.length > 1 ? `${stretch.name}, ${stretch.versions.length} versions` : stretch.latest;
	$: when = (stretch: Stretch) => {
		const start = dayOf(line, stretch.from);
		const began = stretch.before ? `Before ${shortDate(start)}` : shortDate(start);
		if (stretch.to === last) return stretch.before ? 'The newest since before the first count' : `The newest since ${longDate(start)}`;
		return `${began} to ${shortDate(dayOf(line, stretch.to))}`;
	};

	function open(stretch: Stretch) {
		if (isGroup(stretch, detail)) {
			zoomed = stretch;
			picked = null;
			hovered = null;
			return;
		}
		const url = notesUrl(stretch.latest);
		if (url?.startsWith('/')) goto(url);
		else if (url) location.assign(url);
	}
	function leaveZoom() {
		zoomed = null;
		picked = null;
	}
	// The newest one is marked, so bring it into view
	onMount(showNewest);
	$: showNewest(detail, period, zoomed, visible);
	async function showNewest(..._: unknown[]) {
		await tick();
		key?.scrollTo({ left: key.scrollWidth, top: key.scrollHeight });
	}
	const read = (stretch: Stretch) => (hovered = Math.floor((startOf(stretch) + endOf(stretch)) / 2) - from);
	$: guessedAny = shown.some(({ guessed, before }) => guessed && !before);
</script>

<div class="mt-5 flex flex-wrap items-center gap-x-10 gap-y-2">
	<SegmentedControl
		label="What the line shows"
		options={[
			{ value: 'total', label: 'Total' },
			{ value: 'weekly', label: 'Weekly' }
		]}
		bind:value={measure}
	/>
	{#if zoomed}
		<button type="button" class="link-button" on:click={leaveZoom}>Back to all versions</button>
	{:else}
		{#if periods.length > 1}
			<RangePicker ranges={periods} bind:value={period} />
		{/if}
		{#if canGroup}
			<SegmentedControl
				label="Versions"
				options={[
					{ value: 'groups', label: 'Grouped' },
					{ value: 'each', label: 'Every version' }
				]}
				value={detail === 'each' ? 'each' : 'groups'}
				change={(value) => (wanted = value)}
			/>
		{/if}
	{/if}
	<HelpTip class="ml-auto"><span class="block space-y-2">
<p>
	{zoomed
		? `Each color is one version of ${zoomed.name}, while it was the newest.`
		: detail === 'each'
			? 'Each color is the version that was the newest at the time.'
			: 'Each color is a group of versions, while one of them was the newest. Open a group to see each version.'}
</p>
<p>
	Updates count as downloads, so a new version often lifts the line.
	{#if measure === 'total' && !since && !zoomed && keptNote}{keptNote}{/if}
	{#if measure === 'total' && drops.length}
		{drops.length === 1
			? `The drop on ${longDate(dayOf(line, drops[0]))} is Obsidian lowering its count.`
			: 'The drops are Obsidian lowering its count.'}
	{/if}
	{#if guessedAny}Where GitHub gives no usable release date, a version starts on the day we first saw it.{/if}
</p>
	</span></HelpTip>
</div>

<ul
	bind:this={key}
	class="mt-4 flex gap-0.5 overflow-x-auto pb-2 text-sm hide-scrollbar"
	aria-label="Versions in the chart, oldest first"
>
	{#each shown as stretch (stretch.name)}
		<li class="shrink-0">
			<button
				type="button"
				class="flex items-center gap-1.5 rounded-md border px-2 py-1 tabular-nums transition-colors hover:border-foreground/40 {reading?.name ===
				stretch.name
					? 'border-foreground/60'
					: 'border-transparent'}"
				on:pointerenter={(event) => event.pointerType === 'mouse' && read(stretch)}
				on:pointerleave={() => (hovered = null)}
				on:focus={() => (picked = stretch)}
				on:click={() => (picked = stretch)}
				on:dblclick={() => open(stretch)}
			>
				<span class="h-2.5 w-2.5 rounded-full {colorOf(stretch).fill}" aria-hidden="true"></span>
				{isGroup(stretch, detail) ? stretch.name : stretch.latest}
			</button>
		</li>
	{/each}
</ul>

<div class="mt-4">
	<ChartFrame
		label="{name}'s {measure === 'total'
			? 'total downloads'
			: 'weekly downloads'}, {longDate(dayOf(line, from))} to {longDate(
			dayOf(line, to)
		)}, colored by the version that was the newest. Use the arrow keys to read single days."
		{count}
		{max}
		valueLines={valueTicks(max)}
		unit={measure === 'weekly'
			? 'Weekly downloads'
			: since
				? `Downloads since ${longDate(dayOf(line, from))}`
				: 'Total downloads'}
		{dates}
		choose={(index) => open(at(from + index, shown))}
		bind:hovered
		spots={(index) => {
			const value = values[from + index];
			return value === null || value > max
				? []
				: [{ value, fill: colorOf(at(from + index, shown)).fill }];
		}}
	>
		{#each shown as stretch (stretch.name)}
			{@const { path, area } = draw(stretch, values, from, to, max)}
			{@const color = colorOf(stretch)}
			{@const faded = pointed !== null && pointed.name !== stretch.name}
			<g class={color.stroke}>
				<path
					d={area}
					class="{color.area} transition-[fill-opacity]"
					stroke="none"
					fill-opacity={faded ? 0.07 : 0.2}
				/>
				<path
					d={path}
					class="transition-[stroke-opacity]"
					fill="none"
					stroke-opacity={faded ? 0.35 : 1}
					stroke-width={pointed?.name === stretch.name ? 5 : 3}
					stroke-linejoin="round"
					stroke-linecap="butt"
					vector-effect="non-scaling-stroke"
				/>
			</g>
		{/each}
		<svelte:fragment slot="tooltip" let:index>
			{@const stretch = at(from + index, shown)}
			{@const value = values[from + index]}
			{#if stretch}
				<p class="text-sm font-semibold">{isGroup(stretch, detail) ? title(stretch) : stretch.latest}</p>
				<p>{when(stretch)}</p>
				<p class="mt-1 tabular-nums">{earned(stretch)}</p>
				<p class="mt-1 tabular-nums opacity-75">
					{measure === 'weekly' ? 'Week to ' : ''}{shortDate(dayOf(line, from + index))}: {value === null
						? 'no count'
						: measure === 'total'
							? `${formatCount(Math.round(totals[from + index]))} in total`
							: plural(value, 'download')}
				</p>
			{/if}
		</svelte:fragment>
		<div
			slot="beneath"
			class="relative h-6 overflow-hidden border-t border-foreground/40 text-xs"
			aria-hidden="true"
		>
			{#each shown as stretch (stretch.name)}
				{@const share = (endOf(stretch) - startOf(stretch)) / count}
				<span
					class="absolute inset-y-0 overflow-hidden whitespace-nowrap border-t-4 pt-0.5 text-center text-muted-foreground {colorOf(
						stretch
					).border}"
					style="left: {((startOf(stretch) - from + 0.5) / count) * 100}%; width: {share * 100}%"
					>{share >= NAMED ? (isGroup(stretch, detail) ? stretch.name : stretch.latest) : ''}</span
				>
			{/each}
		</div>
	</ChartFrame>
</div>

{#if reading}
	{@const url = notesUrl(reading.latest)}
	<div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-sm" aria-live="polite">
		<span class="flex items-center gap-2 font-semibold">
			<span class="h-3 w-3 rounded-full {colorOf(reading).fill}" aria-hidden="true"></span>
			{isGroup(reading, detail) ? title(reading) : reading.latest}
		</span>
		<span class="text-muted-foreground">{when(reading)}</span>
		<span class="tabular-nums">{earned(reading)}</span>
		{#if isGroup(reading, detail)}
			<button type="button" class="text-link font-medium sm:ml-auto" on:click={() => reading && open(reading)}
				>See each version</button
			>
		{:else if url}
			<a class="text-link font-medium sm:ml-auto" href={url} rel={url.startsWith('/') ? undefined : 'nofollow'}
				>{url.startsWith('/') ? 'What changed in it' : 'Its release on GitHub'}</a
			>
		{/if}
	</div>
{/if}
