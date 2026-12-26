<script lang="ts">
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	// Plays back which plugins were ahead. The page comes with the newest step, and
	// everything before it is loaded when someone presses play, drags the slider or picks a view.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import Pause from 'lucide-svelte/icons/pause';
	import ChevronUp from 'lucide-svelte/icons/chevron-up';
	import Play from 'lucide-svelte/icons/play';
	import { onDestroy, onMount } from 'svelte';
	import { formatCount, shortDate } from '$lib/downloads/axis';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import { DIP, DIP_NOTE } from '$lib/downloads/notes';
	import { tipFor } from '$lib/downloads/pointing';
	import {
		describeReplay,
		OPENING,
		playback,
		type Bar,
		REPLAY_BARS,
		REPLAY_RANGE_LABELS,
		REPLAY_RANGES,
		type Playback,
		type Replay,
		type ReplayMeasure,
		type ReplayOpening,
		type ReplayRange,
		stepAt,
		stepEnd,
		stepWeeks
	} from '$lib/downloads/replay';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { toDate, toDay } from '$lib/downloads/series';
	import { askedOf, pickFrom } from '$lib/share';
	import { PAGE_DATA_PATH } from '$lib/page-data';

	export let title: string;
	/** A category id, or "all" */
	export let source: string;
	export let opening: ReplayOpening;

	const ROW = 44;
	/** Milliseconds in which a row slides to its new place */
	const SLIDE = 600;
	/** Milliseconds for which a row that moved up keeps its arrow */
	const MARKED = 1500;
	/** Milliseconds for which the first rows stand still, so that people see who starts in front */
	const HOLD = 500;
	/** How fast the weeks go by while one plugin passes another, so that there is time to see it */
	const PASSING_SPEED = 0.4;
	/** Seconds from the first step to the last, without the slower moments */
	const SECONDS: Record<ReplayRange, number> = { half: 12, year: 20, all: 40 };

	let { measure, range } = OPENING;
	let replay: Replay | undefined;
	let loading: Promise<Replay | undefined> | undefined;
	let problem = '';
	let playing = false;
	/** Step on the chart, counted from the start of the range. In between two steps while it plays. */
	let at = 0;
	let timer = 0;

	function load(): Promise<Replay | undefined> {
		loading ??= fetch(`${PAGE_DATA_PATH}/replay/${encodeURIComponent(source)}.json?${opening.end}`)
			.then(async (response) => {
				if (!response.ok) throw new Error(String(response.status));
				const loaded: Replay = await response.json();
				// The page can be older than the data after the nightly update
				if (loaded.end !== opening.end) throw new Error('The data is newer than the page');
				problem = '';
				// Together with the weeks, so that the bars never show the first step in between
				at = playback(loaded.plugins, measure, range).frames.length - 1;
				return (replay = loaded);
			})
			.catch(() => {
				loading = undefined;
				problem = "The earlier weeks didn't load, so please try again or reload the page.";
				return undefined;
			});
		return loading;
	}

	$: film = replay && playback(replay.plugins, measure, range);
	$: last = film ? film.frames.length - 1 : 0;
	$: known = new Map((replay?.plugins ?? opening.bars).map((plugin) => [plugin.id, plugin]));
	$: bars = film ? barsAt(film, Math.min(at, last)) : opening.bars;
	$: longest = Math.max(1, bars[0]?.value ?? 1);
	/** The newest step that has been reached */
	$: step = film ? Math.floor(Math.min(at, last)) : 0;
	$: dateOf = (index: number) => stepEnd(opening.end, measure, range, last - index);
	$: date = shortDate(dateOf(step));
	$: finding = replay && film ? describeReplay(replay, film, measure, range) : opening.finding;
	const ranges = REPLAY_RANGES.map((value) => ({ value, label: REPLAY_RANGE_LABELS[value] }));

	function barsAt({ frames, values }: Playback, at: number) {
		const index = Math.floor(at);
		const part = at - index;
		if (!part) return frames[index];
		return [...values]
			.map(([id, each]) => ({ id, value: each[index] + (each[index + 1] - each[index]) * part }))
			.filter(({ value }) => value > 0)
			.sort((a, b) => b.value - a.value)
			.slice(0, REPLAY_BARS);
	}

	/**
	 * The rows in the order they have in the page. It stays the same while rows slide, because
	 * a browser drops the movement of an element that is taken out and put in elsewhere.
	 */
	let order = opening.bars.map(({ id }) => id);
	let places = new Map(opening.bars.map(({ id }, i) => [id, i]));
	/** Rows on their way up lie on top of the ones they pass */
	let lifted = new Set<string>();
	let risen = new Set<string>();
	const timers = new Map<string, number>();
	/** A row that drops out keeps its last value while it slides away */
	let shown = new Map(opening.bars.map(({ id, value }) => [id, value]));
	/** After a jump to another time or view, nobody has passed anybody, and the rows are in place at once */
	let jumped = false;
	let placing = false;
	let followed: Playback | undefined;
	$: if (replay) order = [...order, ...replay.plugins.flatMap(({ id }) => (order.includes(id) ? [] : [id]))];
	$: follow(bars, film);

	function follow(bars: Bar[], film: Playback | undefined) {
		const quiet = jumped || film !== followed;
		jumped = false;
		followed = film;
		for (const { id, value } of bars) shown.set(id, value);
		shown = shown;
		const now = new Map(bars.map(({ id }, i) => [id, i]));
		const moved = now.size !== places.size || [...now].some(([id, i]) => places.get(id) !== i);
		if (!moved) return;
		if (quiet) place();
		else for (const [id, i] of now) if (i < (places.get(id) ?? REPLAY_BARS)) lift(id);
		places = now;
		later('order', SLIDE + 100, settle);
	}

	function place() {
		placing = true;
		lifted = new Set();
		risen = new Set();
		// Rows slide again once the browser has drawn them in their places
		requestAnimationFrame(() => requestAnimationFrame(() => (placing = false)));
	}

	function lift(id: string) {
		lifted = new Set(lifted).add(id);
		risen = new Set(risen).add(id);
		later(`lifted ${id}`, SLIDE, () => (lifted = without(lifted, id)));
		later(`risen ${id}`, MARKED, () => (risen = without(risen, id)));
	}
	const without = (ids: Set<string>, id: string) => new Set([...ids].filter((each) => each !== id));

	function later(name: string, wait: number, run: () => void) {
		clearTimeout(timers.get(name));
		timers.set(name, window.setTimeout(run, wait));
	}

	/** At rest, the keyboard and screen readers go through the rows from first to last */
	function settle() {
		if (playing) return;
		const place = (id: string) => places.get(id) ?? REPLAY_BARS;
		order = [...order].sort((a, b) => place(a) - place(b));
	}

	/** Stops at a whole step, so that the numbers on the bars are real counts */
	function stop() {
		cancelAnimationFrame(timer);
		playing = false;
		at = Math.min(Math.round(at), last);
		later('order', SLIDE + 100, settle);
	}
	onDestroy(() => {
		if (typeof window === 'undefined') return;
		cancelAnimationFrame(timer);
		timers.forEach((each) => clearTimeout(each));
	});

	async function start() {
		playing = true;
		if (!(await ready())) return (playing = false);
		// Someone may have pressed pause while it loaded
		if (!playing) return;
		let hold = 0;
		if (at >= last) [at, jumped, hold] = [0, true, HOLD];
		const perStep = (SECONDS[range] * 1000) / Math.max(1, last);
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		let before: number | undefined;
		let reached = at;
		let speed = 1;
		const advance = (now: number) => {
			// A tab that was in the background goes on where it was
			const passed = Math.min(100, now - (before ?? now));
			before = now;
			if (hold > 0) {
				hold -= passed;
				timer = requestAnimationFrame(advance);
				return;
			}
			const goal = smooth && lifted.size ? PASSING_SPEED : 1;
			speed += (goal - speed) * Math.min(1, passed / 100);
			reached += (passed * speed) / perStep;
			at = Math.min(last, smooth ? reached : Math.floor(reached));
			if (at >= last) stop();
			else timer = requestAnimationFrame(advance);
		};
		cancelAnimationFrame(timer);
		timer = requestAnimationFrame(advance);
	}

	/** Loads the weeks and puts the slider at the newest one the first time */
	async function ready(): Promise<boolean> {
		if (replay) return true;
		return Boolean(await load());
	}

	/** What a link to this chart carries, with the date once someone has left the newest one */
	let moment: string | undefined;
	$: moment = !film || playing ? moment : step < last ? dateOf(step) : undefined;
	$: choice = {
		measure: measure === OPENING.measure ? undefined : measure,
		period: range === OPENING.range ? undefined : range,
		at: moment
	};
	onMount(async () => {
		const asked = askedOf('replay');
		if (!asked?.measure && !asked?.period && !asked?.at) return;
		measure = pickFrom(['running', 'period'], asked.measure) ?? measure;
		range = pickFrom(REPLAY_RANGES, asked.period) ?? range;
		[shownRange, shownMeasure] = [range, measure];
		if (!(await ready())) return ([range, measure] = [shownRange, shownMeasure] = [OPENING.range, OPENING.measure]);
		jumped = true;
		if (asked.at) at = stepAt(asked.at, opening.end, measure, range, playback(replay!.plugins, measure, range).frames.length);
	});

	let shownRange: ReplayRange = range;
	let shownMeasure: ReplayMeasure = measure;
	$: if (range !== shownRange || measure !== shownMeasure) change();
	/** A new range or measure starts at its newest week, or goes on playing from its first */
	async function change() {
		const again = playing;
		const [before, beforeMeasure] = [shownRange, shownMeasure];
		[shownRange, shownMeasure] = [range, measure];
		cancelAnimationFrame(timer);
		playing = false;
		if (!(await ready())) {
			[range, measure] = [shownRange, shownMeasure] = [before, beforeMeasure];
			return;
		}
		jumped = true;
		at = playback(replay!.plugins, measure, range).frames.length - 1;
		if (again) start();
	}

	function drag(event: Event & { currentTarget: HTMLInputElement }) {
		cancelAnimationFrame(timer);
		playing = false;
		at = event.currentTarget.valueAsNumber;
	}

	$: threeMonths = stepWeeks(measure, range) > 4;
	$: heading = `${measure === 'running' ? 'Up to' : threeMonths ? 'Three months to' : 'Four weeks to'} ${date}`;
	const tipText = (name: string, value: number, heading: string) => ({
		value: `${formatCount(Math.round(value))} downloads`,
		note: heading,
		hint: `Click to open ${name}`
	});
</script>

<section aria-labelledby="replay-title" data-testid="leaders-replay">
	<div class="flex items-start justify-between gap-4">
		<h2 id="replay-title" class="text-2xl font-semibold tracking-tight">{title}</h2>
		<div class="flex shrink-0 items-center gap-1">
			<HelpTip
				notes={[
					"Plugins that have since left Obsidian's directory aren't shown.",
					film && dateOf(0) <= DIP.to && DIP_NOTE
				]}
			/>
			<ShareButton chart="replay" {choice} />
		</div>
	</div>
	{#if finding}<p class="mt-1 max-w-3xl text-muted-foreground">{finding}</p>{/if}

	<div class="mt-4 flex flex-wrap gap-x-10 gap-y-2">
		<SegmentedControl label="Measure" options={[
				{ value: 'running', label: 'Running total' },
				{ value: 'period', label: range === 'all' ? 'Per three months' : 'Per four weeks' }
			]} bind:value={measure} />
		<SegmentedControl label="Period" options={ranges} bind:value={range} />
	</div>

	<div class="mt-4 flex items-center gap-3 sm:gap-4">
		<button
			type="button"
			class="flex h-11 shrink-0 items-center gap-2 rounded-full bg-emerald-700 pl-4 pr-5 font-medium text-white hover:bg-emerald-800"
			on:click={() => (playing ? stop() : start())}
		>
			{#if playing}
				<Pause class="h-4 w-4 fill-current" aria-hidden="true" />Pause
			{:else}
				<Play class="h-4 w-4 fill-current" aria-hidden="true" />Play
			{/if}
		</button>
		<input
			type="range"
			class="h-11 min-w-0 flex-1 cursor-pointer accent-emerald-700"
			min="0"
			max={film ? last : 1}
			step="1"
			value={film ? step : 1}
			aria-label="Date"
			aria-valuetext={heading}
			on:pointerdown={ready}
			on:focus={ready}
			on:input={drag}
		/>
	</div>
	{#if problem}<p class="mt-2 text-sm" role="alert">{problem}</p>{/if}

	<p class="mt-3 text-lg font-semibold tabular-nums" data-testid="replay-date">
		{heading}
	</p>
	<p class="text-xs text-muted-foreground">
		{measure === 'period'
			? `Downloads in those ${threeMonths ? 'three months' : 'four weeks'}`
			: range === 'all'
				? 'All downloads so far'
				: `Total downloads since ${shortDate(film ? toDate(toDay(dateOf(0)) - 6) : opening.end)}`}
	</p>

	<div class="mt-4">
		<!-- Rows that come in or drop out do so at the lower edge, where the list is cut off -->
		<ol class="relative isolate" style="height: {REPLAY_BARS * ROW}px; clip-path: inset(-0.5rem -0.75rem 0)">
			{#each order as id (id)}
				{@const plugin = known.get(id)}
				{@const spot = places.get(id)}
				{@const value = shown.get(id) ?? 0}
				{#if plugin}
					<li
						class="absolute inset-x-0 top-0 ease-in-out [transition-property:transform,opacity,visibility] motion-reduce:transition-none"
						class:!transition-none={placing}
						class:invisible={spot === undefined}
						class:opacity-0={spot === undefined}
						style="transform: translateY({(spot ?? REPLAY_BARS) * ROW}px); height: {ROW}px; transition-duration: {SLIDE}ms; z-index: {(lifted.has(id) ? 2 : 1) * REPLAY_BARS - (spot ?? REPLAY_BARS)}"
						data-lifted={lifted.has(id) || undefined}
					>
						<span
							class="absolute -inset-x-2 inset-y-0 rounded-md bg-card shadow-md transition-opacity duration-150 motion-reduce:hidden"
							class:opacity-0={!lifted.has(id)}
							aria-hidden="true"
						></span>
						<a
							href="/plugins/{id}"
							class="group relative block h-full pt-0.5"
							use:tipFor={tipText(plugin.name, value, heading)}
						>
							<span class="flex justify-between gap-3 text-sm leading-5">
								<span class="flex min-w-0 items-center gap-1">
									<span class="truncate font-medium group-hover:underline">{plugin.name}</span>
									<ChevronUp
										class="h-4 w-4 shrink-0 stroke-[3] text-emerald-700 transition-opacity duration-300 dark:text-emerald-400 {risen.has(id)
											? ''
											: 'opacity-0'}"
										aria-hidden="true"
									/>
								</span>
								<span class="tabular-nums text-muted-foreground">{formatCount(Math.round(value))}</span>
							</span>
							<span
								class="mt-0.5 block h-3.5 min-w-1 rounded-sm {LINE_COLORS[plugin.color].fill} {playing
									? ''
									: 'transition-[width] duration-300 motion-reduce:transition-none'}"
								style="width: {Math.min(1, value / longest) * 100}%"
							></span>
						</a>
					</li>
				{/if}
			{/each}
		</ol>
	</div>
</section>
