<script lang="ts">
	// How the categories changed beside each other: as bands that share out each week's downloads, as
	// lines of downloads, or as places. Eight categories have a color. The others are one gray band, or
	// thin gray lines that can still be pointed at.
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { onMount } from 'svelte';
	import { outline, placeLabel, stack, type Layer } from '$lib/bands';
	import {
		GROWTH_OPENING,
		GROWTH_RANGES,
		GROWTH_VIEWS,
		growthSteps,
		openingCategories,
		ranks,
		shareChanges,
		shareText,
		type CategoryGrowth,
		type GrowthRange,
		type GrowthView,
		type GrowthWeeks
	} from '$lib/category-growth';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import {
		dateTicks,
		formatCount,
		formatDate,
		shortDate,
		valueTicks
	} from '$lib/downloads/axis';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import { DIP, DIP_NOTE } from '$lib/downloads/notes';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { AUTOMATED_REQUESTS, toDate, toDay } from '$lib/downloads/series';
	import { PAGE_DATA_PATH } from '$lib/page-data';
	import { ordinal } from '$lib/plugin-opening';
	import { askedOf, listHidden, pickFrom, readHidden } from '$lib/share';

	export let growth: CategoryGrowth;

	const OTHERS = 'others';
	const GRAY = {
		area: 'fill-zinc-300 dark:fill-zinc-700',
		fill: 'bg-zinc-400 dark:bg-zinc-500',
		stroke: 'stroke-zinc-400 dark:stroke-zinc-500',
		ink: 'text-zinc-950 dark:text-zinc-50'
	};
	const VIEW_LABELS: Record<GrowthView, string> = {
		share: 'Share',
		downloads: 'Downloads',
		rank: 'Rank'
	};
	const RANGE_LABELS: Record<GrowthRange, [string, string]> = {
		half: ['6 months', '6 mo'],
		year: ['Year', 'Year'],
		'3-years': ['3 years', '3 yr'],
		all: ['All time', 'All']
	};
	const DURING: Record<GrowthRange, string> = {
		half: 'In the last six months',
		year: 'In the last twelve months',
		'3-years': 'In the last three years',
		all: `Since ${formatDate(growth.opening.dates[0], { month: 'long', year: 'numeric' })}`
	};
	/** Sizes that the names on the bands are fitted to. The chart is never much smaller than these. */
	const WIDE = { width: 900, height: 320 };
	const NARROW = { width: 270, height: 240 };

	let view: GrowthView = 'share';
	let range: GrowthRange = GROWTH_OPENING;
	/** What is drawn, which waits for its numbers */
	let drawnRange: GrowthRange = range;
	let drawnView: GrowthView = view;
	let weeks: GrowthWeeks | undefined;
	let failed = false;
	/** One id for each color */
	let colored = openingCategories(growth);
	let hidden = new Set<string>();
	let hovered: number | null = null;
	let pointed: string | null = null;
	let chosen = growth.changes[0].id;

	const { end, categories } = growth;
	const byId = new Map(categories.map((category) => [category.id, category]));
	const nameOf = (id: string) => byId.get(id)?.name ?? id;

	onMount(() => {
		const asked = askedOf('growth');
		view = pickFrom(GROWTH_VIEWS, asked?.view) ?? view;
		range = pickFrom(GROWTH_RANGES, asked?.period) ?? range;
		const ids = (asked?.with?.split(',') ?? []).filter((id) => byId.has(id));
		if (ids.length) colored = [...new Set([...ids, ...colored])].slice(0, colored.length);
		hidden = new Set([...readHidden(asked)].filter((id) => id === OTHERS || colored.includes(id)));
	});

	$: load(range, view);
	/** The page holds one period. Every other one, and the ranks, need the weeks. */
	async function load(next: GrowthRange, wanted: GrowthView) {
		// Also after a failure, which puts the choice back and has to stay on the page
		if (next === drawnRange && wanted === drawnView) return;
		failed = false;
		if (!weeks && (next !== GROWTH_OPENING || wanted === 'rank')) {
			try {
				const response = await fetch(`${PAGE_DATA_PATH}/periods/category-growth.json`);
				if (!response.ok) throw new Error(String(response.status));
				weeks = await response.json();
			} catch {
				if (range !== next || view !== wanted) return;
				failed = true;
				range = drawnRange;
				view = drawnView;
				return;
			}
			if (range !== next || view !== wanted) return;
		}
		drawnRange = next;
		drawnView = wanted;
	}

	$: steps =
		drawnRange === GROWTH_OPENING && drawnView !== 'rank'
			? growth.opening
			: growthSteps(weeks!, end, drawnRange, drawnView);
	$: days = steps.dates;
	$: changes =
		drawnRange === GROWTH_OPENING
			? growth.changes
			: shareChanges(growthSteps(weeks!, end, drawnRange));
	$: [gained, lost] = [changes[0], changes[changes.length - 1]];

	// The largest stands on the floor of the chart, where a change is easiest to read
	$: order = categories.map(({ id }) => id).filter((id) => colored.includes(id));
	$: rest = categories.map(({ id }) => id).filter((id) => !colored.includes(id));
	$: othersName = `${rest.length} others`;
	const toneOf = (id: string, colored: string[]) => {
		const slot = colored.indexOf(id);
		return slot < 0 ? GRAY : LINE_COLORS[slot];
	};
	$: others = days.map((_, i) =>
		steps.values[order[0]][i] === null
			? null
			: rest.reduce((sum, id) => sum + (steps.values[id][i] ?? 0), 0)
	);

	$: isShare = drawnView === 'share';
	$: shape = isShare ? ('dot' as const) : ('line' as const);
	$: bands = [
		...order.map((id) => ({ id, name: nameOf(id), weeks: steps.values[id] })),
		{ id: OTHERS, name: othersName, weeks: others }
	].filter(({ id }) => !hidden.has(id));
	$: layers = stack(bands, true).map((layer) => ({
		...layer,
		path: outline(layer),
		tone: toneOf(layer.id, colored),
		wide: nameOn(layer, WIDE),
		narrow: nameOn(layer, NARROW)
	}));
	/** A band without room for its whole name takes the first word, such as AI */
	function nameOn(layer: Layer, box: typeof WIDE) {
		for (const name of [layer.name, layer.name.split(' ')[0]]) {
			const place = placeLabel({ ...layer, name }, box);
			// The others are no category, so their name never outshines one
			if (place) return { ...place, name, size: layer.id === OTHERS ? Math.min(place.size, 14) : place.size };
		}
		return null;
	}

	$: places = drawnView === 'rank' ? ranks(steps) : null;
	$: lowest = categories.length;
	/** Gray lines first, so that the ones in color lie on top */
	$: lines = isShare
		? []
		: [...(hidden.has(OTHERS) ? [] : rest), ...order.filter((id) => !hidden.has(id))].map((id) => ({
				id,
				name: nameOf(id),
				tone: toneOf(id, colored),
				gray: !colored.includes(id),
				// The first place is at the top
				values: places
					? places[id].map((place) => (place === null ? null : lowest + 1 - place))
					: steps.values[id]
			}));
	$: max = isShare
		? 100
		: places
			? lowest + 0.6
			: 1.05 * Math.max(1, ...lines.flatMap(({ values }) => values.map((value) => value ?? 0)));

	$: dates = dateTicks(days[0], end).map((tick) => ({
		...tick,
		position:
			((toDay(tick.date) - toDay(days[0])) / Math.max(1, toDay(end) - toDay(days[0]))) *
				(days.length - 1) +
			0.5
	}));
	$: from = toDate(toDay(days[0]) - 7 * steps.size + 1);

	/** Straight across the steps without a count, as the bands go on there too */
	const path = (values: Array<number | null>, max: number) =>
		values
			.flatMap((value, i) => (value === null ? [] : [`${i + 0.5} ${(max - value).toFixed(2)}`]))
			.map((point, i) => `${i ? 'L' : 'M'}${point}`)
			.join('');

	const percent = (part: number | null, whole: number) =>
		part === null || !whole ? 'No count' : shareText(part / whole);
	function rowsAt(index: number, pointed: string | null) {
		if (isShare) {
			const whole = bands.reduce((sum, { weeks }) => sum + (weeks[index] ?? 0), 0);
			// From top to bottom, as the bands stand
			return [...bands].reverse().map(({ id, name, weeks }) => ({
				id,
				name,
				fill: toneOf(id, colored).fill,
				value: percent(weeks[index], whole)
			}));
		}
		return lines
			.filter(({ id, gray, values }) => (!gray || id === pointed) && values[index] !== null)
			.sort((a, b) => b.values[index]! - a.values[index]!)
			.map(({ id, name, tone, values }) => ({
				id,
				name,
				fill: tone.fill,
				value: places ? ordinal(places[id][index]!) : formatCount(values[index]!)
			}));
	}
	const spotsAt = (index: number) =>
		isShare
			? layers.map(({ id, name, high }) => ({
					id,
					name,
					value: high[index],
					fill: toneOf(id, colored).fill
				}))
			: lines.flatMap(({ id, name, tone, values }) =>
					values[index] === null ? [] : [{ id, name, value: values[index]!, fill: tone.fill }]
				);
	/** ChartFrame draws a dot for each, which 21 lines have no room for */
	$: spots = (index: number) => {
		void [layers, lines];
		return spotsAt(index);
	};

	$: if (pointed && pointed !== OTHERS && typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches)
		chosen = pointed;
	const choose = () => {
		if (pointed && pointed !== OTHERS) chosen = pointed;
	};

	/** Gives a category the color of a hidden one, or else of the smallest */
	function show(event: Event & { currentTarget: HTMLSelectElement }) {
		const id = event.currentTarget.value;
		event.currentTarget.value = '';
		if (!id) return;
		const leaving = order.find((one) => hidden.has(one)) ?? order[order.length - 1];
		colored = colored.map((one) => (one === leaving ? id : one));
		hidden = new Set([...hidden].filter((one) => one !== leaving));
		chosen = id;
	}

	$: detail = byId.get(chosen)!;
	$: change = changes.find(({ id }) => id === chosen)!;
	$: place = 1 + categories.findIndex(({ id }) => id === chosen);
	$: stepText = steps.size === 1 ? 'each week' : `as a ${steps.size}-week average`;
	$: units = {
		share: `Share of all downloads, ${stepText}`,
		downloads: `Weekly downloads${steps.size === 1 ? '' : `, ${stepText}`}`,
		rank: `Rank among the ${lowest} categories by downloads`
	}[drawnView];
	$: hiddenNames = [...hidden].map((id) => (id === OTHERS ? 'the others' : nameOf(id)));
	$: choice = {
		view,
		period: range,
		...(colored.some((id, i) => id !== openingCategories(growth)[i]) && { with: colored.join(',') }),
		hide: listHidden(hidden)
	};
</script>

<section aria-labelledby="growth-title" class="page-part">
	<div class="flex items-start justify-between gap-4">
		<h2 id="growth-title" class="text-2xl font-semibold tracking-tight">
			How the categories changed over time
		</h2>
		<div class="flex shrink-0"><HelpTip><span class="block space-y-2">		<p>
			Here each plugin counts once, in its main category, so that the shares add up to 100%.
			Elsewhere on this page a plugin counts in every category it belongs to. Plugins that have since
			left Obsidian's list are included for the time they were in it.
		</p>
		{#if drawnRange === 'all'}
			<p>
				There are few counts from August to September 2021 and from December 2021 to February 2022, so
				the chart joins the months on both sides.
			</p>
		{/if}
		{#if drawnView === 'downloads' && from <= DIP.to && end >= DIP.from}
			<p>{DIP_NOTE}</p>
		{/if}
		{#if from <= AUTOMATED_REQUESTS.to && end >= AUTOMATED_REQUESTS.from}
			<p>
				Automated requests raised the counts of most plugins from July to early November 2026, so part
				of the changes in those months isn't people.
				<a class="text-link" href="/guides/falling-downloads">What happened to the counts</a>
			</p>
		{/if}
		</span></HelpTip><ShareButton chart="growth" {choice} /></div>
	</div>
	<p class="mt-1 max-w-3xl text-muted-foreground" data-testid="growth-finding">
		{DURING[drawnRange]},
		<a class="text-link font-medium" href="/categories/{gained.id}">{nameOf(gained.id)}</a> went from
		{shareText(gained.from)} to {shareText(gained.to)} of all plugin downloads, the biggest gain of any
		category, while
		<a class="text-link font-medium" href="/categories/{lost.id}">{nameOf(lost.id)}</a> went from
		{shareText(lost.from)} to {shareText(lost.to)}.
	</p>

	<div class="mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-2">
		<SegmentedControl
			label="What to show"
			options={GROWTH_VIEWS.map((value) => ({ value, label: VIEW_LABELS[value] }))}
			bind:value={view}
		/>
		<SegmentedControl
			label="Period"
			options={GROWTH_RANGES.map((value) => ({
				value,
				label: RANGE_LABELS[value][0],
				short: RANGE_LABELS[value][1]
			}))}
			bind:value={range}
		/>
	</div>
	{#if failed}
		<p role="alert" class="mt-3 text-sm text-destructive">
			That didn't load, so please pick it again.
		</p>
	{/if}

	<div class="mt-4">
		<ChartKey
			items={[
				...order.map((id) => ({
					id,
					label: nameOf(id),
					shape,
					tone: toneOf(id, colored).fill
				})),
				{ id: OTHERS, label: othersName, shape, tone: view === 'share' ? 'bg-zinc-300 dark:bg-zinc-700' : GRAY.fill }
			]}
			bind:hidden
		/>
		<div class="mb-3 mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
			<label class="flex items-center gap-2">
				Color another one
				<select
					class="h-9 max-w-44 rounded-md border bg-card px-2 text-sm text-foreground"
					on:change={show}
				>
					<option value="">Choose</option>
					{#each rest as id (id)}<option value={id}>{nameOf(id)}</option>{/each}
				</select>
			</label>
		</div>

		<ChartFrame
			label="{VIEW_LABELS[drawnView]} of downloads by category, {shortDate(from)} to {shortDate(end)}"
			count={days.length}
			{max}
			valueLines={isShare ? [25, 50, 75, 100] : places ? [lowest, lowest - 4, lowest - 9, lowest - 14, 1] : valueTicks(max)}
			format={isShare
				? (value) => `${value}%`
				: places
					? (value) => ordinal(lowest + 1 - value)
					: undefined}
			unit="{units}{hiddenNames.length && isShare
				? `, without ${new Intl.ListFormat('en').format(hiddenNames)}`
				: ''}"
			{dates}
			{spots}
			stacked={isShare}
			{choose}
			choosable={() => !!pointed && pointed !== OTHERS}
			bind:hovered
			bind:pointed
		>
			{#if isShare}
				{#each layers as { id, path, tone } (id)}
					<path
						d={path}
						transform="scale({days.length / (days.length - 1)} 1)"
						stroke-width="1.5"
						vector-effect="non-scaling-stroke"
						class="stroke-ground transition-[fill-opacity,stroke-opacity] duration-150 {tone.area} {pointed &&
						pointed !== id
							? '[fill-opacity:0.4] [stroke-opacity:0.4]'
							: ''}"
					/>
				{/each}
			{:else}
				{#each lines as { id, values, tone, gray } (id)}
					<path
						d={path(values, max)}
						fill="none"
						stroke-width={pointed === id ? 4 : gray ? 1 : 2.5}
						stroke-linejoin="round"
						stroke-linecap="round"
						vector-effect="non-scaling-stroke"
						class="{tone.stroke} transition-[stroke-opacity] {pointed && pointed !== id
							? '[stroke-opacity:0.2]'
							: gray
								? '[stroke-opacity:0.6]'
								: ''}"
					/>
				{/each}
			{/if}
			{#if hovered !== null}
				<line
					x1={hovered + 0.5}
					x2={hovered + 0.5}
					y1="0"
					y2={max}
					vector-effect="non-scaling-stroke"
					class="stroke-foreground/60"
				/>
			{/if}
			<svelte:fragment slot="over">
				{#each layers as { id, tone, wide, narrow } (id)}
					{#each isShare && hovered === null ? [{ label: wide, on: 'hidden sm:block' }, { label: narrow, on: 'sm:hidden' }] : [] as { label, on }}
						{#if label}
							<span
								class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-semibold leading-none tracking-tight {tone.ink} {on}"
								style="left:{label.x}%;top:{label.y}%;font-size:{label.size}px"
								aria-hidden="true">{label.name}</span
							>
						{/if}
					{/each}
				{/each}
			</svelte:fragment>
			<svelte:fragment slot="tooltip" let:index>
				<p>
					{steps.size === 1
						? `Week to ${shortDate(days[index])}`
						: `${steps.size} weeks to ${shortDate(days[index])}`}
				</p>
				<LineRows {pointed} rows={rowsAt(index, pointed)} />
			</svelte:fragment>
			<div slot="beneath" class="border-t border-foreground/40"></div>
		</ChartFrame>
	</div>

	<div
		class="mt-6 flex flex-col gap-x-6 gap-y-3 border-t pt-4 sm:flex-row sm:items-center"
		aria-live="polite"
		data-testid="growth-detail"
	>
		<div class="min-w-0 flex-1">
			<p class="flex flex-wrap items-center gap-x-2 font-semibold">
				<span
					class="h-3 w-3 shrink-0 rounded-full {toneOf(chosen, colored).fill}"
					aria-hidden="true"
				></span>
				{detail.name}
				<span class="text-sm font-normal text-muted-foreground">
					{ordinal(place)} of {lowest} in the last four weeks, with {shareText(change.to)} of all downloads{drawnRange === 'all' ||
					shareText(change.from) === shareText(change.to)
						? ''
						: `, ${change.to < change.from ? 'down' : 'up'} from ${shareText(change.from)}`}
				</span>
			</p>
			{#if detail.leaders.length}
				<p class="mt-1 text-sm text-muted-foreground">
					Among plugins with this as their main category, the most downloaded now are {#each detail.leaders as { id, name, share }, i (id)}{i
							? i === detail.leaders.length - 1
								? ' and '
								: ', '
							: ''}<a class="text-link" href="/plugins/{id}">{name}</a> ({shareText(share)}{i ? '' : ' of the category'}){/each}.
					{#if detail.leaders.some(({ id }) => id === 'system3-relay')}
						<a href="https://system3.md" class="underline hover:text-foreground">System 3</a> makes both
						Relay and this site.
					{/if}
				</p>
			{/if}
		</div>
		<a class="link-button shrink-0 self-start sm:self-center" href="/categories/{chosen}"
			>Open this category <ArrowRight class="h-4 w-4" aria-hidden="true" /></a
		>
	</div>

</section>
