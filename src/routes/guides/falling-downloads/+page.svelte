<script lang="ts">
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { formatCompact, formatDate, longDate, valueTicks } from '$lib/downloads/axis';
	import ChartFrame from '$lib/downloads/ChartFrame.svelte';
	import LineRows from '$lib/downloads/LineRows.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';
	// Made by scripts/falling-downloads.py, which explains the estimate
	import numbers from './numbers.json';

	const { weeks, seasons, example } = numbers;

	const day = (date: string) => formatDate(date, { month: 'long', day: 'numeric' });
	const percent = (change: number) => `${Math.abs(Math.round(change * 100))}%`;
	const million = (value: number) => `${(value / 1e6).toFixed(1)} million`;

	const max = 3_300_000;
	const months = weeks.flatMap(({ end }, i) => {
		const label = formatDate(end, { month: 'short' });
		const before = i && formatDate(weeks[i - 1].end, { month: 'short' });
		return i && label !== before ? [{ date: end, label, position: i + 0.5 }] : [];
	});

	const before = weeks.find(({ end }) => end === '2026-10-27')!;
	const now = weeks[weeks.length - 1];
	const automatedPeak = (Math.round(before.middle / 1e4) * 1e4).toLocaleString('en-US');

	/** The two weeks in the middle of November that every year is measured against */
	const BASE = [2, 3];
	const LAST = [6, 7];
	const colors = [
		{ stroke: 'stroke-zinc-300 dark:stroke-zinc-700', fill: 'bg-zinc-300 dark:bg-zinc-700' },
		{ stroke: 'stroke-[#f2a600] dark:stroke-[#d28e05]', fill: 'bg-[#f2a600] dark:bg-[#d28e05]' },
		{ stroke: 'stroke-[#257de0] dark:stroke-[#338ced]', fill: 'bg-[#257de0] dark:bg-[#338ced]' },
		{ stroke: 'stroke-[#ee7fac] dark:stroke-[#e24d8b]', fill: 'bg-[#ee7fac] dark:bg-[#e24d8b]' },
		{ stroke: 'stroke-emerald-700 dark:stroke-emerald-400', fill: 'bg-emerald-700 dark:bg-emerald-400' }
	];
	const years = seasons.map(({ year, weeks }, i) => {
		const mean = (at: number[]) =>
			at.reduce((sum, week) => sum + (weeks[week]?.people ?? 0), 0) / at.length;
		const base = mean(BASE);
		return {
			year,
			color: colors[i],
			values: weeks.map((week) => (week ? (week.people / base) * 100 : null)),
			change: mean(LAST) / base - 1,
			sinceStart: mean(LAST) / mean([0]) - 1
		};
	});
	const ends = seasons[seasons.length - 1].weeks.map(
		(_, i) => new Date(Date.UTC(2026, 10, 3 + 7 * i)).toISOString().slice(0, 10)
	);
	const path = (values: Array<number | null>) =>
		values
			.flatMap((value, i) => (value === null ? [] : [`${i + 0.5},${SEASON_MAX - value}`]))
			.map((point, i) => (i ? 'L' : 'M') + point)
			.join('');
	const SEASON_MAX = 145;

	const forum =
		'https://forum.obsidian.md/t/official-plugin-download-stats-bulk-manifest-json-fetches-of-the-10-latest-versions-dropped-85-around-nov-1-what-are-they-and-are-they-filtered/121588';
	const sources: SourceGroup[] = [
		{
			name: 'The counts',
			links: [
				[
					'Download counts that Obsidian publishes',
					'https://github.com/obsidianmd/obsidian-releases/blob/HEAD/community-plugin-stats.json'
				],
				['About our data', '/data']
			]
		},
		{ name: 'Plugin developers', links: [['Forum topic on the automated requests', forum]] }
	];

	let hoveredWeek: number | null = null;
	let hoveredSeason: number | null = null;
	let pointedYear: string | null = null;
</script>

<GuideLayout slug="falling-downloads" {sources}>
	<svelte:fragment slot="lead">
		Somewhat fewer, as is common near the end of the year, but most of what looks like a fall isn't
		people. Reported downloads fell from {million(before.total)} in
		the week to {day(before.end)} to {million(now.total)} in the week to {day(now.end)}, and we
		estimate that about two thirds of that fall is automated requests that mostly stopped in
		early November.
	</svelte:fragment>

	<figure>
		<div class="mb-2 flex justify-end"><ShareButton chart="weeks" /></div>
		<ul class="legend">
			<li><span class="bg-emerald-600 dark:bg-emerald-500" />Other downloads</li>
			<li><span class="bg-orange-400 dark:bg-orange-500" />Automated requests, estimated</li>
		</ul>
		<ChartFrame
			label="Downloads of all plugins by week, from June to December 2026, split into an estimate of automated requests and everything else. Automated requests rise from July, peak in October and mostly stop in early November."
			count={weeks.length}
			{max}
			valueLines={valueTicks(max)}
			unit="Downloads of all plugins, by week"
			dates={months}
			bind:hovered={hoveredWeek}
		>
			{#each weeks as { total, middle }, i}
				<g opacity={hoveredWeek === null || hoveredWeek === i ? 1 : 0.5}>
					<rect
						x={i + 0.1}
						width="0.8"
						y={max - (total - middle)}
						height={total - middle}
						class="fill-emerald-600 dark:fill-emerald-500"
					/>
					<rect
						x={i + 0.1}
						width="0.8"
						y={max - total}
						height={middle}
						class="fill-orange-400 dark:fill-orange-500"
					/>
				</g>
			{/each}
			<svelte:fragment slot="tooltip" let:index>
				<div>Week to {longDate(weeks[index].end)}</div>
				<div class="font-semibold">{formatCompact(weeks[index].total)} downloads</div>
				<div>about {formatCompact(weeks[index].middle)} of them automated</div>
			</svelte:fragment>
		</ChartFrame>
	</figure>

	<h2>What the automated requests were</h2>
	<p>
		Obsidian's download counts include updates and automated requests as well as new installs. In November a plugin developer
		<a href={forum}>noticed on the Obsidian forum</a> that something had been fetching the ten newest versions
		of thousands of plugins equally often, and that it had mostly stopped around November 1.
	</p>
	<p>
		The same pattern is in the counts we collect. In the week to {day(example[0].end)}, nine older
		versions of <a href="/plugins/3d-semantic-graph">3D Semantic Graph</a> gained exactly
		{example[0].versions[example[0].versions.length - 2][1]} downloads each, while the versions before
		those gained none. In the week to {day(example[1].end)}, only the newest version gained any. People
		don't choose old versions that evenly, but a program that works through a list does.
	</p>
	<p>
		These requests grew from almost nothing in early July to about {automatedPeak} a week
		in late October, so part of the growth that many plugins showed in summer and autumn was automated
		too. We don't know who made the requests or why they stopped, and as of December 24 nobody from
		Obsidian had answered in that topic.
	</p>

	<h2>What the end of the year usually looks like</h2>
	<p>
		With the automated requests taken out, downloads still fell by {percent(years[4].change)} between the
		middle of November and the weeks before Christmas. The same weeks brought falls of
		{percent(years[1].change)} in 2023, {percent(years[2].change)} in 2024 and {percent(years[3].change)} in
		2025, while 2022 saw a rise of {percent(years[0].change)}. In all four of those years, downloads
		jumped in the first week of January.
	</p>
	<p>
		This year began November at a higher level, though, and measured from there the fall is
		{percent(years[4].sinceStart)}, which only 2024 exceeded with {percent(years[2].sinceStart)}. Some of that
		may be automated requests that our estimate misses, and we can't tell how much.
	</p>
	<figure>
		<div class="mb-2 flex justify-end"><ShareButton chart="seasons" /></div>
		<ul class="legend">
			{#each years as { year, color }}
				<li><span class={color.fill} />{year}</li>
			{/each}
		</ul>
		<ChartFrame
			label="Downloads of all plugins without automated requests, by week from early November to late January, for each year from 2022 to 2026. The middle of November is 100. Most years dip in December and jump in the first week of January."
			count={ends.length}
			max={SEASON_MAX}
			valueLines={[50, 100]}
			unit="Weekly downloads without automated requests, where the middle of November is 100"
			dates={ends.flatMap((date, i) =>
				i % 2 ? [] : [{ date, label: formatDate(date, { month: 'short', day: 'numeric' }), position: i + 0.5 }]
			)}
			spots={(index) =>
				years.flatMap(({ year, values, color }) => {
					const value = values[index];
					return value === null ? [] : [{ id: String(year), name: String(year), value, fill: color.fill }];
				})}
			bind:hovered={hoveredSeason}
			bind:pointed={pointedYear}
		>
			{#each years as { year, values, color } (year)}
				<path
					d={path(values)}
					fill="none"
					stroke-width={(year === 2026 ? 4 : 2) + (pointedYear === String(year) ? 1.5 : 0)}
					stroke-linejoin="round"
					stroke-linecap="round"
					vector-effect="non-scaling-stroke"
					class="{color.stroke} transition-[stroke-opacity] {pointedYear && pointedYear !== String(year)
						? '[stroke-opacity:0.2]'
						: ''}"
				/>
			{/each}
			<svelte:fragment slot="tooltip" let:index>
				<div>Week to about {day(ends[index])}</div>
				<LineRows
					pointed={pointedYear}
					rows={years.flatMap(({ year, values, color }) => {
						const value = values[index];
						return value === null
							? []
							: [{ id: String(year), name: `in ${year}`, fill: color.fill, value: String(Math.round(value)) }];
					})}
				/>
			</svelte:fragment>
		</ChartFrame>
	</figure>

	<h2>What this means for one plugin</h2>
	<p>
		If a plugin's chart drops sharply in the first days of November, automated requests are the likely
		reason, above all when the plugin has many versions and few downloads. A slow decline after that is
		what most plugins show in December. Neither tells you that people are leaving. A plugin that keeps
		falling through January, when others recover, is a better sign that something has changed.
	</p>

	<h2>How we worked out the two thirds</h2>
	<p>
		For each plugin and week, we looked at how many downloads each of its ten newest versions gained,
		left out the newest one, and took the middle value of the rest. That is how often the program came
		by, so we multiplied it by the number of versions it fetched. Then we added up all plugins.
	</p>
	<p>
		It is an estimate, and other sensible choices give other answers. Using the smallest or the largest
		plausible count of automated requests, adding up what the older versions gained, and comparing four-week averages instead of single weeks, the share
		lies between 60% and 76%. About a fifth of the estimate assumes that a plugin's two
		newest versions were fetched as often as the others, which the counts can't show. Plugins with fewer than three versions are left out of the automated part,
		because they have nothing to compare.
	</p>
</GuideLayout>

<style lang="postcss">
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		padding: 0;
		list-style: none;
		font-size: 14px;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 7px;
		margin: 0;
	}
	.legend span {
		width: 12px;
		height: 12px;
		border-radius: 3px;
	}
	figure {
		max-width: 900px;
	}
</style>
