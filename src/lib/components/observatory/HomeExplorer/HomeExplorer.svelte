<script lang="ts">
	// Every category beside one chart. The reader picks a category, a period, and whether to see the
	// most downloaded, the fastest growing or the new plugins, or all downloads as one line. The page holds the opening choice, and
	// the rest of a category is one file, fetched when someone asks for it.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onMount } from 'svelte';
	import { goto, replaceState } from '$app/navigation';
	import { dateTicks, formatAbout, formatCompact, formatCount, formatRounded, formatDate, longDate, shortDate, valueTicks } from '$lib/downloads/axis';
	import { changeOf, compareText, percentText } from '$lib/downloads/change';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import ChartKey from '$lib/downloads/ChartKey.svelte';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import {
		ALL,
		EXPLORER_RANGES,
		HOME_RANGE,
		START_DAYS,
		START_TICKS,
		startDay,
		VIEWS,
		explorerDays,
		growthDays,
		offScale,
		type ExplorerCategory,
		type ExplorerData,
		type ExplorerRange,
		type View
	} from '$lib/downloads/explorer';
	import { DIP, DIP_NOTE, MOMENTS } from '$lib/downloads/notes';
	import RangePicker from '$lib/downloads/RangePicker.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { AUTOMATED_REQUESTS, RANGE_DAYS, RANGE_LENGTHS, isByWeek, toDate, toDay } from '$lib/downloads/series';
	import { PAGE_DATA_PATH } from '$lib/page-data';
	import { askedOf, listHidden, pickFrom, readChoice, readHidden } from '$lib/share';

	export let opening: ExplorerData;
	export let categories: ExplorerCategory[];

	const VIEW_LABELS: Record<View, string> = {
		downloads: 'Most downloaded',
		growing: 'Fastest growing',
		new: 'New plugins',
		total: 'All downloads'
	};
	/** So that all of them fit on one line on a phone */
	const VIEW_SHORT_LABELS: Record<View, string> = { ...VIEW_LABELS, downloads: 'Top', growing: 'Growing', new: 'New' };
	const LIST_LABELS: Record<View, string> = { downloads: 'Downloads', growing: 'Change', new: 'New plugins', total: 'Downloads' };
	const TOGETHER = 'together';
	const TOTAL = 'total';
	const AUTOMATED_NOTE =
		'Part of these changes comes from automated requests, which grew from July 2026 and mostly stopped in early November.';

	interface Choice {
		view: View;
		range: ExplorerRange;
		category: string;
	}

	/** What is on the screen. It changes once the numbers are there. */
	let shown: Choice = { view: 'downloads', range: HOME_RANGE, category: opening.id };
	let data = opening;
	let wanted = shown;
	let failed = false;
	/** The period on its button */
	let pickedRange = shown.range;
	$: pickRange(pickedRange);
	function pickRange(range: ExplorerRange) {
		if (range !== wanted.range) choose({ range });
	}

	let measure: 'weeks' | 'running' = 'weeks';
	let hidden = new Set<string>();
	let focused: string | null = null;
	let hovered: number | null = null;
	/** The line pointed at in the chart. `focused` is the one pointed at in the table. */
	let pointed: string | null = null;
	$: lit = focused ?? pointed;
	let explorer: HTMLElement;

	const files = new Map<string, Promise<ExplorerData>>();
	function load(category: string): Promise<ExplorerData> {
		let file = files.get(category);
		if (!file) {
			file = fetch(`${PAGE_DATA_PATH}/explorer/${category}.json`).then((response) => {
				if (!response.ok) throw new Error(`No data for ${category}`);
				return response.json();
			});
			// So that another press tries again
			file.catch(() => files.delete(category));
			files.set(category, file);
		}
		return file;
	}

	const usualMeasure = ({ view, range }: Pick<Choice, 'view' | 'range'>) =>
		range === 'all' && view !== 'total' ? ('running' as const) : ('weeks' as const);

	async function choose(change: Partial<Choice>) {
		const next = { ...wanted, ...change };
		wanted = next;
		pickedRange = next.range;
		failed = false;
		try {
			const held = [data, opening].find(({ id, periods }) => id === next.category && periods[next.range]);
			const found = held ?? (await load(next.category));
			// Someone may have picked something else in the meantime
			if (wanted !== next) return;
			data = found;
		} catch {
			if (wanted === next) {
				wanted = shown;
				pickedRange = shown.range;
				failed = true;
			}
			return;
		}
		if (next.range !== shown.range || usualMeasure(next) !== usualMeasure(shown)) measure = usualMeasure(next);
		shown = next;
		hidden = new Set();
		focused = null;
	}

	onMount(async () => {
		// Links from before December 26, 2026 have the choice after the #
		const asked = askedOf('explorer') ?? readChoice(new URLSearchParams(location.hash.slice(1)));
		const view = pickFrom(VIEWS, asked?.view);
		const range = pickFrom(EXPLORER_RANGES, asked?.period);
		const category = categories.find(({ id }) => id === asked?.category)?.id;
		if (view || range || category) {
			const wish = { view: view ?? shown.view, range: range ?? shown.range, category: category ?? shown.category };
			await choose(wish);
			// It didn't load, or someone has picked something else since
			if (shown.view !== wish.view || shown.range !== wish.range || shown.category !== wish.category) return;
		}
		measure = pickFrom(['weeks', 'running'], asked.measure) ?? measure;
		hidden = readHidden(asked);
	});

	/** A click picks the category here. In a new tab, or without scripts, the link opens its page. */
	function pick(event: MouseEvent, category: string) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		choose({ category });
		if (explorer.getBoundingClientRect().top < 0) explorer.scrollIntoView();
	}

	$: ({ view, range } = shown);
	$: category = categories.find(({ id }) => id === shown.category)!;
	$: isAll = category.id === ALL;
	$: period = data.periods[range]!;
	$: length = range === 'all' ? '' : RANGE_LENGTHS[range];
	$: during = range === 'all' ? '' : `in the last ${length}`;
	/** Over all time, the new plugins are compared by how they started, each from its own first day */
	$: isStarts = view === 'new' && range === 'all';
	$: isTotal = view === 'total';
	$: running = view === 'new' || ((view === 'downloads' || isTotal) && measure === 'running');
	$: showBefore = (view === 'downloads' || isTotal) && !running && range !== 'all';

	interface Drawn {
		id: string;
		name: string;
		stroke: string;
		fill: string;
		values: Array<number | null>;
		cut: number[];
	}
	$: lines = linesOf(period, view, running);
	function linesOf({ downloads, growing, new: added, total }: typeof period, view: View, running: boolean): Drawn[] {
		const draw = (id: string, color: number, values: Drawn['values'], cut: number[] = []) => ({
			id,
			name: data.plugins[id].name,
			...LINE_COLORS[color],
			values,
			cut
		});
		if (view === 'total') {
			return [{ id: TOTAL, name: 'All downloads', ...LINE_COLORS[0], values: running ? total.running : total.weeks, cut: [] }];
		}
		if (view === 'downloads') {
			return downloads.map((line) =>
				running ? draw(line.id, line.color, line.running) : draw(line.id, line.color, line.weeks, line.cut)
			);
		}
		if (view === 'new') return added.lines.map((line) => draw(line.id, line.color, line.running));
		return growing.lines.map((line) => draw(line.id, line.color, line.weeks));
	}
	$: together = {
		id: TOGETHER,
		name: isAll ? 'All plugins together' : 'The whole category',
		stroke: 'stroke-zinc-500 dark:stroke-zinc-400',
		fill: 'bg-zinc-500 dark:bg-zinc-400',
		values: period.growing.together ?? [],
		cut: []
	} satisfies Drawn;
	$: all = view === 'growing' && lines.length && together.values.length ? [...lines, together] : lines;
	$: drawn = all.filter(({ id }) => !hidden.has(id));

	$: count = Math.max(1, ...lines.map(({ values }) => values.length));
	$: days = (view === 'growing' ? growthDays : explorerDays)(range, data.end, count);
	$: smallest = view === 'growing' ? 0.5 : 1;
	/** The line that leaves the chart at the top, so that the others can be read */
	$: beyond = view === 'new' ? offScale(drawn) : null;
	$: max =
		beyond?.top ??
		Math.max(
			view === 'growing' ? 1.5 : 1,
			...drawn.flatMap(({ values, cut }) => values.map((value, i) => (cut.includes(i) ? 0 : (value ?? 0))))
		) * 1.05;
	$: dates = isStarts
		? START_TICKS.map((tick) => ({ ...tick, position: toDay(tick.date) + 0.5 }))
		: dateTicks(days[0], data.end).map((tick) => ({
				...tick,
				position:
					((toDay(tick.date) - toDay(days[0])) / Math.max(1, toDay(data.end) - toDay(days[0]))) * (count - 1) + 0.5
			}));
	$: unit = unitOf(view, range, running);
	$: comparedFrom = toDate(
		toDay(data.end) - (range === 'all' ? RANGE_DAYS.quarter : 2 * RANGE_DAYS[range])
	);
	$: isAutomated =
		view !== 'new' &&
		!isTotal &&
		!(view === 'downloads' && range === 'all') &&
		comparedFrom <= AUTOMATED_REQUESTS.to &&
		data.end >= AUTOMATED_REQUESTS.from;
	$: notes = [
		...(isAutomated ? [AUTOMATED_NOTE] : []),
		...(range === 'all' || view === 'new' || isTotal || days[0] > DIP.to ? [] : [DIP_NOTE]),
		...(view === 'growing' && range === 'all'
			? [`Our records begin on ${longDate(data.began)}, so plugins that are older than that start there.`]
			: []),
		...(isStarts ? ['Plugins that got more than a quarter of these downloads, and at least 1,000, on a single day are left out, because that is a jump in the counts.'] : []),
		...(isStarts && lines.some(({ values }) => values[START_DAYS] === null)
			? ['A line that stops early is a plugin that arrived less than three months ago.']
			: []),
		...(view === 'downloads' ? [period.kept, ...period.downloads.map(({ note }) => note)] : [])
	].filter(Boolean);

	/** What moved the line of all downloads, with the point that is marked */
	$: moments =
		isTotal && !running
			? MOMENTS.flatMap((moment) => {
					const at = days.flatMap((day, i) => (day >= moment.from && day <= moment.to ? [i] : []));
					const values = lines[0].values;
					const middle = at[at.length >> 1];
					return at.length && values[middle] !== null ? [{ ...moment, at, middle, value: values[middle]! }] : [];
				})
			: [];
	$: momentAt = (index: number) => moments.find(({ at }) => at.includes(index));

	function unitOf(view: View, range: ExplorerRange, running: boolean): string {
		if (view === 'new') return range === 'all' ? "Total downloads in each plugin's first three months" : 'Total downloads since each plugin arrived';
		if (view === 'growing' && range === 'all') return "Growth in weekly downloads, where 1× is a typical week in each plugin's first three months";
		if (view === 'growing') return `Growth in weekly downloads, where 1× is a typical week in the ${RANGE_LENGTHS[range as 'month']} before`;
		if (running) return range === 'all' ? 'Total downloads' : 'Total downloads since the period began';
		return 'Weekly downloads';
	}

	function path(values: Drawn['values'], max: number): string {
		let drawing = false;
		let d = '';
		values.forEach((value, i) => {
			if (value !== null) d += `${drawing ? 'L' : 'M'}${i + 0.5} ${(max - value).toFixed(3)}`;
			drawing = value !== null;
		});
		return d;
	}

	$: tipTitle = (index: number) =>
		isStarts
			? startDay(index)
			: running
				? `By ${longDate(days[index])}`
				: `${view === 'growing' && range === 'all' ? 'Four weeks' : 'Week'} to ${shortDate(days[index])}`;

	const times = (value: number) => `${value.toFixed(value < 10 ? 1 : 0)}×`;
	const formatValue = (value: number | null, view: View) =>
		value === null ? 'No count' : view === 'growing' ? times(value) : formatCount(value);
	const dayOf = (date: string, range: ExplorerRange) =>
		range === 'all' ? monthYear(date) : range === 'year' ? shortDate(date) : formatDate(date, { month: 'short', day: 'numeric' });
	const monthYear = (date: string) => formatDate(date, { month: 'short', year: 'numeric' });

	$: title = `${{ downloads: 'Most downloaded plugins', growing: 'Fastest growing plugins', new: isStarts ? 'Biggest plugin launches' : 'Most downloaded new plugins', total: isAll ? 'All Obsidian plugin downloads' : 'All plugin downloads' }[view]}${isAll ? '' : ` in ${category.name}`}`;
	$: finding = describe(period, view, range);
	function describe({ downloads, growing, new: added, total }: typeof period, view: View, range: ExplorerRange): string {
		if (view === 'total') {
			const { value, previous } = total;
			if (range === 'all') return `${formatAbout(value)} downloads so far`;
			// The sentence gives the earlier number itself, rounded like the first
			const change = previous ? compareText({ value, previous, skipped: 1 }, false) : null;
			return `${formatAbout(value)} downloads ${during}${change ? `, ${change} ${change.startsWith('about') ? 'as' : `from ${formatAbout(previous!)} in`} the ${length} before` : ''}`;
		}
		if (view === 'downloads') {
			const [first] = downloads;
			if (!first) return 'Nothing here has been counted yet.';
			const { name, since } = data.plugins[first.id];
			if (range === 'all') return `${name} leads with ${formatCount(first.value)} downloads since we began counting it in ${monthYear(since)}.`;
			const change = compareText(first.compared, false);
			return `${name} leads with ${formatCount(first.value)} downloads ${during}${change ? `, ${change} ${change.includes('from') ? 'in' : change.startsWith('about') ? 'as' : 'on'} the ${length} before` : ''}.`;
		}
		if (view === 'new') {
			const [first] = added.lines;
			if (!first) return `No new plugins arrived here ${during || 'since our records began'}.`;
			if (range === 'all') {
				const days = first.running.findLastIndex((value) => value !== null);
				const start = days < START_DAYS ? `${days} days` : 'three months';
				return `${data.plugins[first.id].name} was downloaded ${formatCount(first.value)} times in its first ${start}, the biggest launch among the ${formatCount(added.compared!)} plugins compared here, which arrived since ${formatDate(data.began, { month: 'long', year: 'numeric' })}.`;
			}
			return `${formatCount(added.count)} ${added.count === 1 ? 'plugin' : 'plugins'} arrived ${during}, and ${data.plugins[first.id].name} leads them with ${formatCount(first.value)} downloads so far.`;
		}
		const { floor, lines } = growing;
		if (!lines.length) return `No plugin with at least ${floor} downloads a week kept growing here${during && ` ${during}`}, but another period may show some.`;
		const [first] = lines;
		if (range === 'all') {
			return `${data.plugins[first.id].name} went from ${formatCount(first.before)} downloads in a typical week of its first three months to ${formatCount(first.now)} in the last three. This compares plugins that began with at least ${floor} a week, and leaves out rises that didn't last.`;
		}
		return `${data.plugins[first.id].name} went from ${formatCount(first.before)} to ${formatCount(first.now)} downloads in a typical week. This compares plugins that had at least ${floor} a week in the ${length} before, and leaves out rises that didn't last.`;
	}

	$: columns = {
		downloads: range === 'all' ? ['Total downloads', 'Counted since'] : ['Downloads', 'Change'],
		growing: ['Growth', 'Weekly downloads'],
		new: [isStarts ? 'First 3 months' : 'Downloads', 'Arrived'],
		total: []
	}[view];
	$: rows = rowsOf(period, view, range);
	function rowsOf({ downloads, growing, new: added }: typeof period, view: View, range: ExplorerRange) {
		if (view === 'total') return [];
		const row = (id: string, value: string, detail: string) => ({ id, ...data.plugins[id], value, detail });
		if (view === 'growing') {
			return growing.lines.map(({ id, before, now }) =>
				row(id, times(now / before), `${formatCount(before)} to ${formatCount(now)}`)
			);
		}
		if (view === 'new') {
			return added.lines.map(({ id, value }) => row(id, formatCount(value), dayOf(data.plugins[id].since, range)));
		}
		return downloads.map(({ id, value, compared }) => {
			const { since } = data.plugins[id];
			const change = range === 'all' ? monthYear(since) : compareText(compared, false);
			return row(id, formatCount(value), change ?? (changeOf(compared) === null ? `counted since ${monthYear(since)}` : ''));
		});
	}

	/** Categories have no growth over all time worth comparing, because plugins kept being added to them */
	$: listed = view === 'growing' && range === 'all' ? ('downloads' as const) : view;
	function listValue({ periods }: ExplorerCategory, view: View, range: ExplorerRange): string {
		const { downloads, change, added, total } = periods[range];
		if (view === 'total') return formatRounded(total);
		if (view === 'new') return formatCount(added);
		if (view === 'growing') return change === null ? '' : percentText(change);
		return formatRounded(downloads);
	}

	/** What the bar behind a category measures. A change can be a fall, so that view has no bars. */
	function sizeOf({ id, periods }: ExplorerCategory, view: View, range: ExplorerRange): number {
		// All of them together would leave every other bar a sliver
		if (id === ALL || view === 'growing') return 0;
		return periods[range][view === 'new' ? 'added' : view === 'total' ? 'total' : 'downloads'];
	}
	$: largest = Math.max(1, ...categories.map((item) => sizeOf(item, listed, range)));
</script>

<section
	bind:this={explorer}
	aria-labelledby="explorer-title"
	class="flex scroll-mt-4 flex-col lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-10"
>
	<nav aria-label="Categories" class="order-last mt-10 lg:order-none lg:mt-0">
		<p class="flex items-baseline justify-between px-2.5 pb-1.5 text-xs text-muted-foreground">
			<span class="text-xl font-semibold tracking-tight text-foreground lg:text-sm">Categories</span>
			{LIST_LABELS[listed]}
		</p>
		<ul>
			{#each categories as item (item.id)}
				{@const isShown = item.id === wanted.category}
				{@const size = sizeOf(item, listed, range)}
				<li>
					<a
						href={item.id === ALL ? '/plugins' : `/categories/${item.id}`}
						aria-current={isShown ? 'true' : undefined}
						class="relative flex items-baseline justify-between gap-2 rounded-md px-2.5 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring lg:py-2 {isShown
							? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-zinc-950'
							: 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40'}"
						on:click={(event) => pick(event, item.id)}
					>
						{#if size}
							<span
								aria-hidden="true"
								data-size-bar
								class="absolute inset-y-0.5 left-0 min-w-[3px] rounded transition-[width] duration-300 motion-reduce:transition-none {isShown
									? 'bg-white/20 dark:bg-zinc-950/20'
									: 'bg-emerald-600/15 dark:bg-emerald-400/20'}"
								style:width="{(size / largest) * 100}%"
							></span>
						{/if}
						<span class="relative truncate {isShown ? 'font-medium' : ''}">{item.name}</span>
						<span class="relative shrink-0 text-xs tabular-nums {isShown ? '' : 'text-muted-foreground'}"
							>{listValue(item, listed, range)}</span
						>
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div class="min-w-0" aria-busy={wanted !== shown}>
		<label class="mb-4 block text-sm text-muted-foreground lg:hidden">
			Category
			<select
				class="mt-1 block h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground"
				value={wanted.category}
				on:change={(event) => choose({ category: event.currentTarget.value })}
			>
				{#each categories as { id, name } (id)}<option value={id}>{name}</option>{/each}
			</select>
		</label>
		<div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:border-b">
			<div role="group" aria-label="What to show" class="flex w-full flex-wrap justify-between gap-x-2 border-b sm:w-auto sm:justify-start sm:gap-6 sm:border-0">
				{#each VIEWS as option (option)}
					<button
						type="button"
						aria-pressed={wanted.view === option}
						class="-mb-px whitespace-nowrap border-b-2 pb-2.5 pt-2 text-[0.95rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base {wanted.view ===
						option
							? 'border-emerald-600 text-foreground'
							: 'border-transparent text-muted-foreground hover:text-foreground'}"
						on:click={() => choose({ view: option })}
						><span class="sm:hidden">{VIEW_SHORT_LABELS[option]}</span><span class="hidden sm:inline">{VIEW_LABELS[option]}</span></button
					>
				{/each}
			</div>
			<div class="sm:mb-2">
				<RangePicker ranges={EXPLORER_RANGES} bind:value={pickedRange} />
			</div>
		</div>

		<div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
			<h2 id="explorer-title" class="mr-auto text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
			<a class="text-link text-sm font-medium" href={isAll ? '/plugins' : `/categories/${category.id}`}
				>{isAll ? 'Browse all' : `Open ${category.name},`} {formatCount(category.pluginCount)} plugins</a
			>
			<ShareButton chart="explorer" choice={{
					view,
					measure: (view === 'downloads' || isTotal) && measure !== usualMeasure(shown) ? measure : undefined,
					period: range,
					category: category.id,
					hide: listHidden(hidden)
				}} />
		</div>
		<p class="mt-1 max-w-3xl text-pretty text-muted-foreground" aria-live="polite">
			{#if failed}That didn't load, so this is still what you saw before. Please try again.{:else}{finding}{/if}
		</p>

		{#if lines.length}
			<div class="mt-3 transition-opacity {wanted === shown ? '' : 'opacity-50'}">
				<div class="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
					{#if !isTotal}
						<ChartKey
							items={all.map(({ id, name, fill }) => ({ id, label: name, shape: 'line', tone: fill }))}
							bind:hidden
						/>
					{/if}
					{#if isTotal || (view === 'downloads' && range !== 'all')}
						<SegmentedControl
							label="How to count"
							options={[
								{ value: 'weeks', label: 'Per week' },
								{ value: 'running', label: 'Running total' }
							]}
							bind:value={measure}
						/>
					{/if}
				</div>
				<ChartFrame
					label="Line chart: {title} {isTotal ? finding : `${during}, with the same plugins in the table below`}"
					{count}
					{max}
					valueLines={valueTicks(max, smallest)}
					format={view === 'growing' ? (value) => `${value}×` : undefined}
					{unit}
					{dates}
					split={showBefore ? count / 2 : null}
					spots={(index) =>
						drawn.flatMap(({ id, name, values, fill }) => {
							const value = values[index];
							return value == null || value > max ? [] : [{ id, name, value, fill }];
						})}
					choose={isTotal ? (index) => goto(momentAt(index)?.href ?? '') : undefined}
					choosable={(index) => !!momentAt(index)?.href}
					bind:hovered
					bind:pointed
				>
					{#if view === 'growing'}
						<line x1="0" x2={count} y1={max - 1} y2={max - 1} vector-effect="non-scaling-stroke" stroke-dasharray="3 4" class="stroke-foreground/50" />
					{/if}
					{#each drawn as { id, values, stroke } (id)}
						<path
							d={path(values, max)}
							fill="none"
							stroke-width={lit === id ? 3.5 : id === TOGETHER ? 1.5 : 2}
							stroke-linejoin="round"
							stroke-linecap="round"
							vector-effect="non-scaling-stroke"
							class="{stroke} transition-[stroke-opacity] {lit && lit !== id ? '[stroke-opacity:0.2]' : ''}"
						/>
					{/each}
					{#if hovered !== null}
						<line x1={hovered + 0.5} x2={hovered + 0.5} y1="0" y2={max} vector-effect="non-scaling-stroke" class="stroke-foreground/40" />
					{/if}
					<svelte:fragment slot="over">
						{#each moments as { middle, value, from } (from)}
							<span
								class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground/70 bg-background"
								style="left: {((middle + 0.5) / count) * 100}%; top: {100 - (value / max) * 100}%"
								data-testid="moment"
							></span>
						{/each}
						{#if beyond && hovered === null}
							{@const { line, reaches, at } = beyond}
							<p
								class="pointer-events-none absolute top-1 flex max-w-[48%] items-center gap-1.5 whitespace-nowrap text-xs font-medium"
								style={at < count / 2
									? `left: calc(${((at + 0.5) / count) * 100}% + 10px)`
									: `right: calc(${100 - ((at - 0.5) / count) * 100}% + 10px)`}
								data-testid="off-scale"
							>
								<span class="h-2 w-2 shrink-0 rounded-full {line.fill}" aria-hidden="true"></span>
								<span class="truncate">{line.name}</span>
								<span>to {formatCompact(reaches)} ↑</span>
							</p>
						{/if}
					</svelte:fragment>
					<svelte:fragment slot="tooltip" let:index>
						<p>{tipTitle(index)}</p>
						<LineRows
							{pointed}
							rows={[...drawn]
								.filter(({ values }) => values[index] != null)
								.sort((a, b) => (b.values[index] ?? 0) - (a.values[index] ?? 0))
								.map(({ id, name, fill, values }) => ({ id, name, fill, value: formatValue(values[index], view) }))}
						/>
						{#if momentAt(index)}
							<p class="mt-1 max-w-44 text-pretty font-medium">{momentAt(index)?.says}</p>
						{/if}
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

				{#if rows.length}
				<table class="mt-3 w-full text-left text-sm">
					<thead class="text-xs text-muted-foreground">
						<tr>
							<th class="py-2 pr-4 font-normal">Plugin</th>
							<th class="hidden py-2 pr-4 font-normal md:table-cell">What it does</th>
							<th class="whitespace-nowrap py-2 pr-4 text-right font-normal">{columns[0]}</th>
							<th class="whitespace-nowrap py-2 text-right font-normal">{columns[1]}</th>
						</tr>
					</thead>
					<tbody>
						{#each rows as { id, name, description, value, detail } (id)}
							<tr
								class="border-t transition-colors {lit === id ? 'bg-emerald-50 dark:bg-emerald-950/40' : ''}"
								on:pointerenter={() => (focused = hidden.has(id) ? null : id)}
								on:pointerleave={() => (focused = null)}
							>
								<td class="pr-4 md:whitespace-nowrap"
									><a
										class="text-link block py-2 font-medium"
										href="/plugins/{id}"
										on:focus={() => (focused = hidden.has(id) ? null : id)}
										on:blur={() => (focused = null)}>{name}</a
									></td
								>
								<td class="hidden w-full max-w-0 truncate pr-4 text-muted-foreground md:table-cell" title={description}
									>{description}</td
								>
								<td class="whitespace-nowrap pr-4 text-right tabular-nums">{value}</td>
								<td class="text-right text-xs tabular-nums text-muted-foreground {isStarts ? 'whitespace-nowrap' : 'sm:whitespace-nowrap'}">{detail}</td>
							</tr>
						{/each}
					</tbody>
				</table>
				{/if}
				{#if notes.length}
					<div class="mt-3 space-y-1 text-xs text-muted-foreground">
						{#each notes as note (note)}<p>{note}</p>{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</section>
