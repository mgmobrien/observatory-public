<script lang="ts">
	// The plugin on one chart with the leaders of its category, the plugins most like it, or any
	// plugin that someone adds. A name in the key above the chart hides or shows its line, and the
	// arrow beside it opens the plugin's page.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import Plus from 'lucide-svelte/icons/plus';
	import { onMount, tick } from 'svelte';
	import {
		COMPARE_RANGE_LABELS,
		RANGE_STEPS,
		RANGES,
		rangeSource,
		draw,
		lineUp,
		firstView,
		startsWithLeaders,
		viewsFor,
		VIEW_LABELS,
		type Range,
		type View
	} from '$lib/compare';
	import { dateTicks, formatCount, shortDate } from '$lib/downloads/axis';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { toDate, toDay } from '$lib/downloads/series';
	import { DIP, DIP_NOTE } from '$lib/downloads/notes';
	import type {
		CategoryLeaders,
		ComparedPlugin,
		LongPlugin,
		LongTotals,
		LongTracks
	} from '$lib/next-plugins';
	import { ordinal } from '$lib/plugin-opening';
	import { askedOf, listHidden, pickFrom, readHidden, readPlaces } from '$lib/share';
	import { createSearchStore } from '$lib/search/store';

	export let id: string;
	export let name: string;
	/** Missing when the plugin is no longer counted */
	export let own: ComparedPlugin | undefined;
	/** Closest first */
	export let similar: ComparedPlugin[];
	/** Missing when the plugin has no category */
	export let category: ({ id: string; name: string } & Pick<CategoryLeaders, 'plugins' | 'totals'>) | undefined;
	export let dataDate: string;
	/** Set on a maker's page, where `similar` holds the maker's other plugins */
	export let maker = '';

	const WEEKS = 26;
	/** Plugins that a group puts beside this one, so that there is room to add another */
	const GROUP_SIZE = 4;
	/** The two greens are left out, because green is the page's own plugin */
	const COLORS = [0, 1, 3, 4, 6].map((i) => LINE_COLORS[i]);
	const OWN = {
		stroke: 'stroke-emerald-600 dark:stroke-emerald-500',
		fill: 'bg-emerald-600 dark:bg-emerald-500',
		area: 'fill-emerald-600 dark:fill-emerald-500'
	};

	type Group = 'leaders' | 'similar';
	const drawable = (plugins: ComparedPlugin[]) =>
		plugins.filter((plugin) => plugin.id !== id && plugin.weeks.length > 1).slice(0, GROUP_SIZE);
	const groups: Record<Group, ComparedPlugin[]> = {
		leaders: drawable(category?.plugins ?? []),
		similar: drawable(similar)
	};
	const groupOptions = [
		{ value: 'leaders' as const, label: `Top in ${category?.name}` },
		{ value: 'similar' as const, label: maker ? 'Their plugins' : 'Most similar' }
	].filter(({ value }) => groups[value].length);
	// The page's subject comes first
	if (maker) groupOptions.reverse();
	const asHalf = (plugin: ComparedPlugin) => ({ ...plugin, values: plugin.weeks });
	const ownHalf = own && asHalf(own);
	const views = viewsFor(ownHalf, WEEKS, category);

	let group: Group =
		groups.leaders.length &&
		!(maker && groups.similar.length) &&
		(!groups.similar.length || startsWithLeaders(ownHalf, groups.leaders))
			? 'leaders'
			: 'similar';
	let shownGroup = group;
	let view: View = group === 'leaders' ? firstView(ownHalf, WEEKS, category) : 'downloads';
	let hovered: number | null = null;
	/** The plugin whose line is pointed at */
	let pointed: string | null = null;

	/** Every plugin that has been on the chart, by id */
	const byId = new Map([...groups.leaders, ...groups.similar].map((p) => [p.id, p]));
	/** The plugin in each color, so that a plugin keeps its color while others come and go */
	let slots: Array<string | null> = fill(groups[group].map((plugin) => plugin.id));
	let added: string[] = [];
	/** Ids whose lines are hidden. They keep their place in the key. */
	let hidden: string[] = [];

	function fill(ids: string[], before: Array<string | null> = []): Array<string | null> {
		const next = COLORS.map((_, i) => (ids.includes(before[i] ?? '') ? before[i] : null));
		for (const other of ids) {
			if (!next.includes(other)) next[next.indexOf(null)] = other;
		}
		return next;
	}

	// Time ranges other than half a year are loaded when someone asks for them
	let long = new Map<string, LongTracks>();
	let longTotals: LongTotals | undefined;
	/** The range on the chart, which follows `range` once its data has arrived */
	let range: Range = 'half';
	let shownRange: Range = range as Range;
	let problem = '';
	$: changeRange(range);
	$: if (group !== shownGroup) show(group);
	function show(next: Group) {
		shownGroup = next;
		const rest = groups[next].map((plugin) => plugin.id).filter((other) => !added.includes(other));
		slots = fill([...added, ...rest].slice(0, COLORS.length), slots);
		// Shares say nothing when hardly any of the plugins are in the category
		const inside = slots.filter((id) => id && byId.get(id)?.categories.includes(category?.id ?? ''));
		if (view === 'share' && inside.length < 2) view = 'downloads';
	}

	const placesOf = (slots: Array<string | null>) => slots.map((id) => id ?? '').join(',').replace(/,+$/, '');
	/** What a link to this chart carries. Left out as long as it is what the page opens with. */
	$: shareChoice = {
		view: view === opening.view ? undefined : view,
		period: shownRange === 'half' ? undefined : shownRange,
		// An empty place keeps the colors of the plugins after it
		with: placesOf(slots) === opening.ids ? undefined : placesOf(slots),
		hide: listHidden(hidden)
	};
	const opening = { view, ids: placesOf(slots) };

	onMount(async () => {
		const asked = askedOf('compare');
		if (!asked) return;
		range = pickFrom(RANGES, asked.period) ?? range;
		if (asked.with) {
			const places = readPlaces(asked.with, id, COLORS.length);
			const found = await Promise.all(
				places.map((other) => (other ? (byId.get(other) ?? loadPlugin(other).catch(() => null)) : null))
			);
			const plugins = found.filter((plugin) => plugin !== null);
			if (plugins.length) {
				for (const plugin of plugins) byId.set(plugin.id, plugin);
				// The group that most of them come from is the one that was chosen
				const from = (one: Group) => groups[one].filter(({ id }) => plugins.some((plugin) => plugin.id === id)).length;
				const other: Group = group === 'leaders' ? 'similar' : 'leaders';
				if (from(other) > from(group)) group = shownGroup = other;
				added = plugins.map((plugin) => plugin.id).filter((other) => !groups[group].some(({ id }) => id === other));
				slots = COLORS.map((_, i) => found[i]?.id ?? null);
			}
		}
		hidden = [...readHidden(asked)];
		view = pickFrom(views, asked.view) ?? (asked.with && view === 'share' ? 'downloads' : view);
	});

	const getJson = async <T,>(path: string): Promise<T> => {
		const response = await fetch(path);
		if (!response.ok) throw new Error(`${path}: ${response.status}`);
		return response.json();
	};
	async function loadPlugin(other: string): Promise<ComparedPlugin> {
		const { plugin, tracks } = await getJson<LongPlugin>(
			`/plugins/${encodeURIComponent(other)}/compared.json`
		);
		long.set(other, tracks);
		return plugin;
	}

	/** Loads the longer ranges of every plugin that lacks them. One that fails doesn't hold up the others. */
	async function loadPlugins() {
		// Both groups, so that switching between them never waits
		const wanted = [...byId.keys(), ...(own ? [id] : [])].filter((other) => !long.has(other));
		await Promise.all(wanted.map((other) => loadPlugin(other).catch(() => null)));
		long = long;
	}

	let retrying = false;
	async function retry() {
		retrying = true;
		await loadPlugins();
		retrying = false;
	}

	async function changeRange(next: Range) {
		if (next === shownRange) return;
		problem = '';
		if (rangeSource(next) !== 'page') {
			const loads: Array<Promise<unknown>> = [loadPlugins()];
			if (category && !longTotals) {
				loads.push(
					getJson<LongTotals>(`/categories/${encodeURIComponent(category.id)}/totals.json`)
						.then((totals) => (longTotals = totals))
						.catch(() => null)
				);
			}
			await Promise.all(loads);
			// Someone may have picked another range in the meantime
			if (next !== range) return;
			if ((own && !long.has(id)) || (category && !longTotals)) {
				range = shownRange;
				problem = "That period didn't load, so please try again.";
				return;
			}
		}
		shownRange = next;
	}

	function toggle(other: string) {
		hidden = hidden.includes(other) ? hidden.filter((id) => id !== other) : [...hidden, other];
	}

	function remove(other: string) {
		added = added.filter((id) => id !== other);
		hidden = hidden.filter((id) => id !== other);
		slots = slots.map((id) => (id === other ? null : id));
	}

	function add(plugin: ComparedPlugin) {
		byId.set(plugin.id, plugin);
		if (!slots.includes(plugin.id)) {
			if (!slots.includes(null)) {
				// A hidden one makes room, or the last of the group, or the first one that was added
				const last = [...groups[group]]
					.reverse()
					.find((p) => slots.includes(p.id) && !added.includes(p.id));
				remove(hidden.find((id) => slots.includes(id)) ?? last?.id ?? added[0]);
			}
			slots = fill([...slots.filter((id): id is string => id !== null), plugin.id], slots);
		}
		added = [...added.filter((id) => id !== plugin.id), plugin.id];
		// A share of the category would leave out the plugin that someone just asked for
		if (view === 'share' && !plugin.categories.includes(category?.id ?? '')) view = 'downloads';
	}

	// Adding a plugin
	const search = createSearchStore();
	let adding = false;
	let query = '';
	let addProblem = '';
	let input: HTMLInputElement;
	let addButton: HTMLButtonElement;
	$: if (query.trim()) search.search(query);
	else search.clear();
	$: found = (
		query.trim()
			? ($search.results?.plugins ?? [])
			: [...groups.similar, ...groups.leaders].filter(
					(plugin, i, all) => all.findIndex((other) => other.id === plugin.id) === i
				)
	)
		.filter((plugin) => plugin.id !== id && !slots.includes(plugin.id))
		.slice(0, 6);

	async function open() {
		adding = true;
		await tick();
		input.focus();
	}
	async function close() {
		adding = false;
		query = '';
		addProblem = '';
		await tick();
		addButton?.focus();
	}
	async function choose(plugin: { id: string; name: string }) {
		addProblem = '';
		try {
			const known = byId.get(plugin.id);
			const loaded =
				known && (shownRange === 'half' || long.has(plugin.id)) ? known : await loadPlugin(plugin.id);
			add(loaded);
			close();
		} catch (error) {
			addProblem =
				error instanceof Error && error.message.endsWith('404')
					? `Obsidian doesn't count downloads of ${plugin.name} yet, so it can't go on the chart.`
					: `${plugin.name} didn't load, so please try again.`;
		}
	}

	$: others = slots.flatMap((other, i) => {
		const plugin = other ? byId.get(other) : undefined;
		return plugin ? [{ plugin, ...COLORS[i], own: false }] : [];
	});
	$: lines = own ? [{ plugin: own, ...OWN, own: true }, ...others] : others;
	$: source = rangeSource(shownRange);
	$: byDay = shownRange === 'month';
	/** Null where the plugin's longer ranges didn't load */
	const track = (
		plugin: ComparedPlugin,
		source: ReturnType<typeof rangeSource>,
		long: Map<string, LongTracks>
	) =>
		source === 'page'
			? { values: plugin.weeks, places: plugin.places }
			: long.get(plugin.id)?.[source];
	$: tracks = lines.flatMap(({ plugin: { id, categories }, plugin }) => {
		const found = hidden.includes(id) ? undefined : track(plugin, source, long);
		return found ? [{ id, categories, ...found }] : [];
	});
	/** Plugins whose longer ranges didn't load. Without them, nobody can say who is ahead. */
	$: unloaded = lines
		.map(({ plugin }) => plugin)
		.filter((plugin) => !hidden.includes(plugin.id) && !track(plugin, source, long));
	/** "All time" begins with the first week of the oldest plugin on the chart */
	$: steps =
		RANGE_STEPS[shownRange] ??
		Math.max(
			WEEKS,
			...tracks.map(({ values }) => {
				const first = values.findIndex((value) => value !== null);
				return first < 0 ? 0 : values.length - first;
			})
		);
	$: totals = source === 'page' ? category?.totals : longTotals?.[source];
	$: drawing = draw(
		view,
		tracks,
		steps,
		category && totals && { id: category.id, name: category.name, totals: lineUpTotals(totals, steps) },
		byDay ? 'day' : 'week'
	);
	const lineUpTotals = (totals: number[], steps: number) => lineUp(totals, steps).map((v) => v ?? 0);
	$: count = steps - drawing.from;
	$: rows = lines.map((line) => {
		const values = drawing.values.get(line.plugin.id);
		return { ...line, id: line.plugin.id, name: line.plugin.name, values };
	});
	$: drawn = rows.flatMap((row) => (row.values ? [{ ...row, values: row.values }] : []));
	$: latest = (values: Array<number | null> | undefined) => values?.[values.length - 1] ?? null;
	/** The page's own plugin first, then the others from the top line down */
	$: key = [...rows].sort((a, b) => {
		const height = ({ values }: typeof a) => {
			const value = latest(values);
			return value === null ? -Infinity : drawing.scale(value);
		};
		return Number(b.own) - Number(a.own) || height(b) - height(a) || 0;
	});

	$: days = byDay ? 1 : 7;
	$: from = toDate(toDay(dataDate) - days * (count - 1));
	$: dates = dateTicks(from, dataDate).map((tick) => ({
		...tick,
		position: (toDay(tick.date) - toDay(from)) / days + 0.5
	}));
	$: weekEnd = (index: number) => shortDate(toDate(toDay(from) + days * index));
	/** The first day on the chart. A week is drawn at its last day. */
	$: firstDay = shortDate(byDay ? from : toDate(toDay(from) - 6));
	$: period = `${firstDay} to ${shortDate(dataDate)}`;

	/** Breaks the line where a week was not counted */
	function path(values: Array<number | null>, { scale, max }: typeof drawing) {
		let pen = 'M';
		return values
			.map((value, i) => {
				if (value === null) {
					pen = 'M';
					return '';
				}
				const step = `${pen}${i + 0.5} ${(max - scale(value)).toFixed(4)}`;
				pen = 'L';
				return step;
			})
			.join('');
	}

	/** Bands on top of each other, with the page's own plugin at the bottom */
	$: bands = drawing.stacked
		? stack([...drawn].sort((a, b) => Number(b.own) - Number(a.own) || latest(b.values)! - latest(a.values)!))
		: [];
	function stack(plugins: typeof drawn) {
		let below: number[] = new Array(count).fill(0);
		return plugins.map((plugin) => {
			const floor = below;
			const top = floor.map((value, i) => value + (plugin.values[i] ?? 0));
			below = top;
			return { ...plugin, floor, top };
		});
	}
	const edge = (values: number[], max: number) =>
		values.map((value, i) => `${i + 0.5} ${(max - value).toFixed(5)}`);

	const inWords = (count: number) => ['None', 'One', 'Two', 'Three', 'Four', 'Five'][count];
	const joined = (names: string[]) =>
		names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

	/** One sentence with what the view shows about this plugin */
	$: finding = describe(view, drawing, unloaded.length ? drawn.filter(({ own }) => own) : drawn, weekEnd);
	function describe(view: View, { say, values }: typeof drawing, plugins: typeof drawn, weekEnd: (index: number) => string): string {
		const mine = values.get(id);
		const now = latest(mine);
		if (!mine || now === null) return '';
		const first = mine.find((value): value is number => value !== null)!;
		const rivals = plugins.filter((plugin) => !plugin.own && latest(plugin.values) !== null);
		const ahead = rivals.filter((plugin) => latest(plugin.values)! > now).length;
		if (view === 'downloads') {
			if (!rivals.length) return `${name} had ${formatCount(own?.week ?? 0)} downloads this week.`;
			if (ahead === 0) return `${name} had the most downloads of these plugins this week.`;
			if (ahead > 2)
				return `${inWords(ahead)} of these plugins had more downloads than ${name} this week.`;
			const names = rivals.filter(({ values }) => latest(values)! > now).map(({ name }) => name);
			return `${ahead === 1 && rivals.length > 1 ? 'Only ' : ''}${joined(names)} had more downloads than ${name} this week.`;
		}
		if (view === 'growth') {
			const change = Math.round((now - 1) * 100);
			const start = `the week to ${weekEnd(0)}`;
			const own =
				change === 0
					? `as many downloads this week as in ${start}`
					: now >= 3
						? `${now.toFixed(1)} times as many downloads this week as in ${start}`
						: `${Math.abs(change)}% ${change > 0 ? 'more' : 'fewer'} downloads this week than in ${start}`;
			if (!rivals.length) return `${name} had ${own}.`;
			return `${name} had ${own}, and ${
				ahead === 0 ? 'none' : ahead === rivals.length ? 'all' : inWords(ahead).toLowerCase()
			} of the others here did better.`;
		}
		if (view === 'rank')
			return first === now
				? `${name} is ${ordinal(now)} of all plugins this week, the same as in the week to ${weekEnd(mine.indexOf(first))}.`
				: `${name} went from ${ordinal(first)} to ${ordinal(now)} of all plugins since the week to ${weekEnd(mine.indexOf(first))}.`;
		return `${name} got ${say(now)} of all downloads in ${category?.name} this week, compared with ${say(first)} in the week to ${weekEnd(mine.indexOf(first))}.`;
	}

	$: missing = rows
		.filter(({ id, values }) => !values && !hidden.includes(id))
		.filter(({ id }) => !unloaded.some((plugin) => plugin.id === id))
		.map(({ name }) => name);

	/** Why a growth chart starts later than the chosen period, or an empty string */
	$: lateStart = explainStart(drawing.startedBy ?? [], firstDay);
	function explainStart(ids: string[], firstDay: string): string {
		if (!ids.length) return '';
		const names = joined(ids.map((other) => (other === id ? name : (byId.get(other)?.name ?? other))));
		const why = `The chart starts on ${firstDay} because ${names} had too few downloads to measure growth before then, or had only just come out.`;
		return ids.length === 1 && ids[0] !== id ? `${why} Hide ${names} to look further back.` : why;
	}
</script>

<svelte:window on:keydown={(event) => adding && event.key === 'Escape' && close()} />

<section id="compare" aria-labelledby="compare-title" class="scroll-mt-20">
	<div class="flex items-start justify-between gap-4">
		<h2 id="compare-title" class="text-2xl font-semibold tracking-tight">
			{maker ? `How ${maker}'s plugins compare` : own ? `How ${name} compares` : `Plugins like ${name}`}
		</h2>
		<div class="flex shrink-0">
			{#if byDay || from <= DIP.to || lateStart || source === 'all'}<HelpTip><span class="block space-y-2">	{#if byDay}
		<p>
			Each point is the average of the seven days up to it, so that weekends don't make the lines
			zigzag.
		</p>
	{:else if from <= DIP.to}
		<p>{DIP_NOTE}</p>
	{/if}
	{#if lateStart}<p>{lateStart}</p>{/if}
	{#if source === 'all' && (view === 'share' || view === 'rank')}
		<p>
			Plugins that have since left Obsidian's directory aren't counted.
		</p>
	{/if}
</span></HelpTip>{/if}
			<ShareButton chart="compare" choice={shareChoice} />
		</div>
	</div>
	{#if finding}<p class="mt-1 max-w-3xl text-muted-foreground">{finding}</p>{/if}

	<div class="mt-4 flex flex-wrap gap-x-10 gap-y-2">
		{#if groupOptions.length > 1}
			<SegmentedControl
				label="Compare with"
				options={groupOptions}
				bind:value={group}
			/>
		{/if}
		{#if views.length > 1}
			<SegmentedControl
				label="Show"
				options={views.map((value) => ({ value, label: VIEW_LABELS[value] }))}
				bind:value={view}
			/>
		{/if}
		<SegmentedControl
			label="Period"
			options={RANGES.map((value) => ({ value, label: COMPARE_RANGE_LABELS[value] }))}
			bind:value={range}
		/>
	</div>

	<ul class="-ml-2 mt-4 flex flex-wrap gap-x-2 text-sm sm:gap-x-3" data-testid="compare-key">
		{#each key as { id, name, fill, own, values } (id)}
			{@const value = latest(values)}
			{@const off = hidden.includes(id)}
			<li class="flex min-h-9 max-w-full items-stretch">
				<button
					type="button"
					class="flex min-w-0 items-center gap-1.5 pl-2 rounded-md hover:bg-muted sm:gap-2 {own ? 'pr-2' : 'pr-0.5'}"
					aria-pressed={!off}
					title={off ? `Show ${name}` : `Hide ${name}`}
					on:click={() => toggle(id)}
				>
					<span
						class="h-1 w-3.5 shrink-0 rounded-full {off ? 'bg-muted-foreground/40' : fill}"
					></span>
					<span class="truncate" class:font-semibold={own} class:text-muted-foreground={off} class:line-through={off}
						>{name}</span
					>
					{#if value !== null}
						<span class="shrink-0 tabular-nums text-muted-foreground">{drawing.say(value)}</span>
					{/if}
				</button>
				{#if !own || maker}
					<a
						class="flex w-8 shrink-0 items-center justify-center rounded-md text-emerald-700 hover:bg-muted dark:text-emerald-400"
						href="/plugins/{id}"
						aria-label="Open {name}"
						title="Open {name}"><ChevronRight class="h-4 w-4" aria-hidden="true" /></a
					>
				{/if}
			</li>
		{/each}
		<li>
			<button
				bind:this={addButton}
				type="button"
				class="flex min-h-9 items-center gap-1.5 rounded-md px-2 font-medium text-emerald-700 hover:bg-muted dark:text-emerald-400"
				aria-expanded={adding}
				on:click={() => (adding ? close() : open())}
				><Plus class="h-3.5 w-3.5" aria-hidden="true" />Add a plugin</button
			>
		</li>
	</ul>

	{#if adding}
		<div class="pane mt-3 max-w-md p-3" data-testid="compare-add">
			<div class="flex gap-2">
				<input
					bind:this={input}
					bind:value={query}
					type="search"
					aria-label="Find a plugin to compare"
					placeholder="Any plugin, such as Dataview"
					class="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-base sm:text-sm"
				/>
				<button type="button" class="link-button" on:click={close}>Close</button>
			</div>
			<ul class="mt-2">
				{#each found as plugin (plugin.id)}
					<li>
						<button
							type="button"
							class="block w-full truncate rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
							on:click={() => choose(plugin)}
							><span class="font-medium">{plugin.name}</span>
							<span class="text-muted-foreground">{plugin.description}</span></button
						>
					</li>
				{/each}
			</ul>
			{#if query.trim() && !$search.isLoading && !found.length}
				<p class="px-2 text-sm text-muted-foreground">
					{$search.failed ? "The search didn't work, so please try again." : 'No other plugin matches that.'}
				</p>
			{/if}
			{#if addProblem}<p class="px-2 text-sm" role="alert">{addProblem}</p>{/if}
		</div>
	{/if}

	{#if problem}<p class="mt-3 text-sm" role="alert">{problem}</p>{/if}

	<p class="mt-4 text-sm font-medium" data-testid="compare-period">{period}</p>
	<div class="mt-2 transition-opacity" class:opacity-50={range !== shownRange} aria-busy={range !== shownRange}>
		<ChartFrame
			label="{drawing.stacked ? 'Area' : 'Line'} chart. {drawing.unit}, {period}, for {drawn
				.map(({ name }) => name)
				.join(', ')}. Use the arrow keys to read single {byDay ? 'days' : 'weeks'}."
			{count}
			max={drawing.max}
			valueLines={drawing.lines}
			format={drawing.label}
			unit={drawing.unit}
			{dates}
			spots={(index) =>
				drawing.stacked
					? bands.map(({ id, name, top, fill }) => ({ id, name, value: top[index], fill }))
					: drawn.flatMap(({ id, name, values, fill }) => {
							const value = values[index];
							return value === null ? [] : [{ id, name, value: drawing.scale(value), fill }];
						})}
			stacked={drawing.stacked}
			bind:hovered
			bind:pointed
		>
			{#if drawing.stacked}
				{#each bands as { id, floor, top, area } (id)}
					<path
						d="M{edge(top, drawing.max).join('L')}L{edge(floor, drawing.max).reverse().join('L')}Z"
						class="{area} stroke-ground transition-[fill-opacity,stroke-opacity] {pointed && pointed !== id
							? '[fill-opacity:0.4] [stroke-opacity:0.4]'
							: ''}"
						stroke-width="1"
						vector-effect="non-scaling-stroke"
					/>
				{/each}
			{:else}
				{#each [...drawn].reverse() as { id, values, stroke, own } (id)}
					<path
						d={path(values, drawing)}
						fill="none"
						stroke-width={(own ? 4 : 2.5) + (pointed === id ? 1.5 : 0)}
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
						class="{stroke} transition-[stroke-opacity] {pointed && pointed !== id
							? '[stroke-opacity:0.2]'
							: ''}"
					/>
				{/each}
			{/if}
			{#if hovered !== null}
				<line
					x1={hovered + 0.5}
					x2={hovered + 0.5}
					y1="0"
					y2={drawing.max}
					vector-effect="non-scaling-stroke"
					class="stroke-foreground/40"
				/>
			{/if}
			<svelte:fragment slot="tooltip" let:index>
				<p>{byDay ? 'Average day in the week to' : 'Week to'} {weekEnd(index)}</p>
				<LineRows
					{pointed}
					rows={drawn
						.flatMap(({ id, name, fill, values }) => {
							const value = values[index];
							return value === null ? [] : [{ id, name, fill, value }];
						})
						.sort((a, b) => drawing.scale(b.value) - drawing.scale(a.value))
						.map((row) => ({ ...row, value: drawing.say(row.value) }))}
				/>
			</svelte:fragment>
		</ChartFrame>
	</div>
	{#if unloaded.length}
		<p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" role="alert">
			{joined(unloaded.map(({ name }) => name))} didn't load for this period.
			<button type="button" class="link-button" disabled={retrying} on:click={retry}>Try again</button>
		</p>
	{/if}
	{#if missing.length}
		<p class="mt-2 text-sm text-muted-foreground">
			{view === 'share'
				? `${joined(missing)} ${missing.length === 1 ? "isn't" : "aren't"} in ${category?.name}, so this view leaves ${missing.length === 1 ? 'it' : 'them'} out.`
				: `${joined(missing)} ${missing.length === 1 ? 'is' : 'are'} too new or too small to measure growth.`}
		</p>
	{/if}
</section>
