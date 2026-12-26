<script lang="ts">
	// A treemap of downloads in a chosen period, colored by the change on the period before. The week
	// comes with the page, and the longer periods are fetched when someone picks one.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onMount } from 'svelte';
	import { askedOf, pickFrom } from '$lib/share';
	import { PAGE_DATA_PATH, type LongerPeriods, type PeriodTile, type PeriodTiles } from '$lib/page-data';
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import ChangeScale from './ChangeScale.svelte';
	import RangePicker from './RangePicker.svelte';
	import Treemap from './Treemap.svelte';
	import { shortDate } from './axis';
	import { changeTone } from './change';
	import { AUTOMATED_REQUESTS, PERIODS, RANGE_DAYS, periodWords, toDate, toDay, type Period, type PeriodWords, type Range } from './series';

	export let kind: 'movers' | 'categories' | 'makers';
	export let week: PeriodTiles;
	/** Last day of the period */
	export let end: string;
	export let label: string;
	export let shape: 'tall' | 'full';
	/** What stands on a tile, what it says when someone points at it, and where it leads */
	export let describe: (
		tile: PeriodTile,
		words: PeriodWords
	) => { note: string; detail: string; hint: string; href: string };
	/** The period that is drawn, and its tiles, for the words around the chart */
	export let period: Period = 'week';
	export let shown: PeriodTiles = week;
	/** Name of the chart in links to it (src/lib/share.ts) */
	export let share: string;

	let picked: Range = period;
	let longer: LongerPeriods | undefined;
	let failed = false;

	onMount(() => {
		picked = pickFrom(PERIODS, askedOf(share)?.period) ?? picked;
	});

	$: pick(picked as Period);
	async function pick(next: Period) {
		// Also after a failure, which puts the choice back and has to stay on the page
		if (next === period) return;
		failed = false;
		if (next !== 'week' && !longer) {
			try {
				const response = await fetch(`${PAGE_DATA_PATH}/periods/${kind}.json`);
				if (!response.ok) throw new Error(String(response.status));
				longer = await response.json();
			} catch {
				// Another one can have been picked in the meantime
				if (picked !== next) return;
				failed = true;
				picked = period;
				return;
			}
			if (picked !== next) return;
		}
		period = next;
		shown = next === 'week' ? week : longer![next];
	}

	$: words = periodWords(period);
	$: from = toDate(toDay(end) - RANGE_DAYS[period] + 1);
	$: automated =
		toDate(toDay(from) - RANGE_DAYS[period]) <= AUTOMATED_REQUESTS.to && end >= AUTOMATED_REQUESTS.from;
	$: tiles = shown.tiles.map((tile) => ({
		...tile,
		...describe(tile, words),
		tone: changeTone(tile.change, period)
	}));
</script>

<div data-chart={share}>
<div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
	<RangePicker ranges={PERIODS} bind:value={picked} />
	<p class="text-sm text-muted-foreground" data-testid="period">{shortDate(from)} to {shortDate(end)}</p>
	<div class="ml-auto flex">
		{#if automated || $$slots.default}<HelpTip><span class="block space-y-2"><slot />
{#if automated}
	<p data-testid="automated-note">
		Part of these changes comes from automated requests, which grew from July 2026 and mostly stopped in early
		November.
	</p>
{/if}
</span></HelpTip>{/if}
		<ShareButton chart={share} choice={{ period }} /></div>
</div>
{#if failed}
	<p role="alert" class="mb-3 text-sm text-destructive">That period didn't load, so please pick it again.</p>
{/if}
<div class="mb-3"><ChangeScale typical={shown.typical} {period} /></div>
<Treemap {label} {tiles} {shape} />
</div>
