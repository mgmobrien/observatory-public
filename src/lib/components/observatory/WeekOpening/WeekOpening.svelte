<script lang="ts">
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	// Leads with what brings people back: how a plugin is doing, and what is new
	import { onMount } from 'svelte';
	import { askedOf, listHidden, readHidden } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import PeriodTreemap from '$lib/downloads/PeriodTreemap.svelte';
	import type { Period, PeriodWords } from '$lib/downloads/series';
	import { formatCount, formatDate } from '$lib/downloads/axis';
	import { dayCount, percentText } from '$lib/downloads/change';
	import type { WeekChanges, MoverTile, PeriodTile, PeriodTiles } from '$lib/page-data';
	import type { ThisWeek } from '$lib/this-week';
	import ArrivalScatter from './ArrivalScatter.svelte';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';
	import LeadersChart from './LeadersChart.svelte';
	import { prepareStories, storyOfTheDay } from './stories';

	export let week: ThisWeek;
	export let changes: WeekChanges;
	export let pluginCount: number;

	const monthDay = (date: string) => formatDate(date, { month: 'long', day: 'numeric' });
	const shortDay = (date: string) => formatDate(date, { month: 'short', day: 'numeric' });

	/** What the chart of movers shows, which the words above it follow */
	let moverPeriod: Period = 'week';
	let moved: PeriodTiles = { typical: changes.typical, tiles: changes.movers };
	$: stories = prepareStories({ ...changes, movers: moved.tiles as MoverTile[] }, week, moverPeriod);
	let shown = String(storyOfTheDay(prepareStories(changes, week), week.end));

	/** What the reader switched off in two of the charts */
	let placesHidden = new Set<string>();
	let newestHidden = new Set<string>();

	onMount(() => {
		// A link to one of these charts opens its story
		const kinds = { movers: 'movers', places: 'leaders', newest: 'newest' };
		const chart = Object.keys(kinds).find((name) => askedOf(name)) as keyof typeof kinds | undefined;
		const at = stories.findIndex(({ kind }) => chart && kind === kinds[chart]);
		if (at >= 0) shown = String(at);
		placesHidden = readHidden(askedOf('places'));
		newestHidden = readHidden(askedOf('newest'));
	});

	const describeMover = ({ id, value, change }: PeriodTile, { before }: PeriodWords) => {
		const [comparison, sign] = (change ?? 0) > 0 ? ['more', '+'] : ['fewer', '−'];
		return {
			href: `/plugins/${id}`,
			note: `${sign}${formatCount(value)}`,
			detail: `${formatCount(value)} ${comparison} downloads than ${before}, ${percentText(change ?? 0)}`,
			hint: 'Open its page'
		};
	};
	$: added = week.weeks[week.weeks.length - 1].added ?? 0;
	$: lists = [
		{
			title: 'New versions',
			href: '/updates',
			more: `See ${formatCount(changes.updates.count)} updated plugins`,
			rows: changes.updates.plugins.map(({ id, name, version, date }) => ({
				id,
				name,
				value: version,
				detail: shortDay(date)
			}))
		},
		{
			title: 'New plugins',
			href: '/new',
			more: `See ${formatCount(added)} new plugins`,
			rows: changes.arrivals.map(({ id, name, downloads }) => ({
				id,
				name,
				value: formatCount(downloads),
				detail: 'downloads'
			}))
		},
		{
			title: 'Climbing',
			href: '/categories',
			more: 'See the leaders in each category',
			rows: changes.climbing.map(({ id, name, week, change }) => ({
				id,
				name,
				value: percentText(change ?? 0),
				detail: `${formatCount(week)} this week`
			}))
		},
		{
			title: 'Most downloaded',
			href: '/plugins',
			more: `See all ${formatCount(pluginCount)} plugins`,
			rows: changes.leaders.map(({ id, name, week, change, uncounted }) => ({
				id,
				name,
				value: formatCount(week),
				detail: [
					change === null ? 'this week' : percentText(change) + (uncounted ? '' : ' on the week before'),
					...(uncounted ? [`${dayCount(uncounted)} not counted`] : [])
				].join(', ')
			}))
		}
	].filter(({ rows }) => rows.length);
</script>

<section
	class="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
	aria-labelledby="opening"
>
	<div>
		<h1
			id="opening"
			class="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl"
		>
			This week in Obsidian plugins
		</h1>
		<p class="mt-4 max-w-xl text-lg text-muted-foreground">
			See who gained, who leads and what is new, or look up any of
			{formatCount(pluginCount)} plugins to see how it is doing. The numbers are updated daily.
		</p>
		<div class="mt-6"><SearchOrAsk id="week-search" floating /></div>
		<p class="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
			<a class="text-link font-medium" href="/following">Follow the plugins you use</a>
			<a class="text-link font-medium" href="/plugins">Browse all plugins</a>
			<a class="text-link font-medium" href="/categories">Explore the categories</a>
			<a class="text-link font-medium" href="/loadouts">See how people use Obsidian</a>
		</p>
	</div>

	<div class="min-w-0">
		<SegmentedControl
			label="Story"
			options={stories.map(({ label }, i) => ({ value: String(i), label }))}
			bind:value={shown}
		/>
		<!-- All stories share one place, so switching never moves the page -->
		<div class="mt-5 grid">
			{#each stories as { kind, value, name, text, href, caption, deeper }, i (kind)}
				<div
					data-chart
					class="col-start-1 row-start-1 flex min-w-0 flex-col {String(i) === shown ? '' : 'invisible'}"
					data-testid="story"
				>
					<p class="flex flex-wrap items-end gap-x-4 gap-y-1">
						<a
							href={deeper?.href ?? href}
							class="text-5xl font-semibold leading-none tracking-tighter text-emerald-600 hover:text-emerald-700 dark:text-emerald-500 dark:hover:text-emerald-400 sm:text-6xl"
							>{value}</a
						>
						<span class="flex-[1_1_14rem] text-balance text-lg font-semibold leading-snug sm:text-xl">
							{#if name}<a class="text-link" {href}>{name}</a>{' '}{/if}{text}
						</span>
					</p>
					<p class="mb-4 mt-3 text-xs text-muted-foreground">
						{caption}
						{#if deeper}<a class="text-link font-medium" href={deeper.href}>{deeper.text}</a>{/if}
					</p>
					<div class="flex-1">
						{#if kind === 'movers'}
							<PeriodTreemap
								kind="movers"
								week={{ typical: changes.typical, tiles: changes.movers }}
								end={week.end}
								label="Plugins that gained or lost the most downloads"
								shape="tall"
								describe={describeMover}
								bind:period={moverPeriod}
								bind:shown={moved}
								share="movers"
							/>
						{:else if kind === 'leaders'}
							<div class="mb-2 flex items-center justify-end gap-1"><HelpTip notes={['Downloads include updates. A plugin can place too low in a week when Obsidian missed a day of its counts.']} /><ShareButton chart="places" choice={{ hide: listHidden(placesHidden) }} /></div>
							<LeadersChart places={changes.places} end={week.end} bind:hidden={placesHidden} />
						{:else}
							<div class="mb-2 flex justify-end"><ShareButton chart="newest" choice={{ hide: listHidden(newestHidden) }} /></div>
							<ArrivalScatter plugins={changes.newest} start={week.start} end={week.end} bind:hidden={newestHidden} />
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="mt-14" aria-labelledby="changes">
	<h2 id="changes" class="text-2xl font-semibold tracking-tight">What changed this week</h2>
	<p class="mt-1 text-muted-foreground">
		<time datetime={week.start}>{monthDay(week.start)}</time> to
		<time datetime={week.end}>{monthDay(week.end)}</time>, with updates included in the downloads
	</p>
	<div class="mt-5 grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
		{#each lists as { title, href, more, rows } (title)}
			<div class="flex min-w-0 flex-col border-t pt-4">
				<h3 class="text-lg font-semibold">{title}</h3>
				<ul class="-mx-2 mt-2 flex-1">
					{#each rows as row (row.id)}
						<li
							class="relative flex items-baseline justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
						>
							<a
								class="text-link min-w-0 truncate font-medium after:absolute after:inset-0"
								href="/plugins/{row.id}">{row.name}</a
							>
							<span class="shrink-0 text-right text-sm">
								<span class="ml-auto block max-w-[7rem] truncate font-semibold tabular-nums">{row.value}</span>
								<span class="block text-xs text-muted-foreground">{row.detail}</span>
							</span>
						</li>
					{/each}
				</ul>
				<a class="link-button mt-3 self-start" {href}>{more}</a>
			</div>
		{/each}
	</div>
	{#if week.left}
		<p class="mt-4 text-sm text-muted-foreground">
			<a class="text-link" href="/departed">{formatCount(week.left)} plugins</a> dropped off Obsidian's list
			this week, and some of them may come back.
		</p>
	{/if}
</section>
