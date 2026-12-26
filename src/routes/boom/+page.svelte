<script lang="ts">
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import { onMount } from 'svelte';
	import { askedOf, listHidden, pickFrom, readHidden } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { AUTOMATIC_REVIEW_DATE } from '$lib/departed-plugins';
	import { formatCompact, formatCount, formatDate } from '$lib/downloads/axis';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { boomHeadline, times, yearlyGrowth, type MonthSeries } from '$lib/plugin-boom';
	import MonthLines from './MonthLines.svelte';

	export let data;

	let measure: 'growth' | 'projects' = 'growth';
	/** What the reader switched off in the two charts that have a key */
	let projectsHidden = new Set<string>();
	let queueHidden = new Set<string>();
	onMount(() => {
		const asked = askedOf('projects');
		measure = pickFrom(['growth', 'projects'], asked?.measure) ?? measure;
		projectsHidden = readHidden(asked);
		queueHidden = readHidden(askedOf('queue'));
	});

	$: ({ boom } = data);
	$: ({ months } = boom);
	$: obsidian = boom.projects.find(({ id }) => id === 'obsidian')!;
	$: obsidianGrowth = yearlyGrowth(obsidian.values);
	$: raycast = boom.projects.find(({ id }) => id === 'raycast')!;
	$: growth = new Map(boom.projects.map(({ id, values }) => [id, yearlyGrowth(values)]));
	$: others = boom.projects
		.filter(({ id }) => id !== 'obsidian' && (growth.get(id) ?? 0) >= 2)
		.sort((a, b) => growth.get(b.id)! - growth.get(a.id)!);
	$: slower = boom.projects.filter(({ id }) => (growth.get(id) ?? 2) < 2);
	$: raycastNewest = raycast.values[raycast.values.length - 1];
	$: newest = months[months.length - 1];
	$: period = `${monthName(months[months.length - 3], false)} to ${monthName(newest)}`;

	$: ({ creditedNow, creditedBefore } = boom);
	$: kitGrowth = yearlyGrowth(boom.kit);
	$: listedNow = total(boom.listed.slice(-3));
	$: listedBefore = total(boom.listed.slice(-15, -12));

	$: leftOut = [...new Set(boom.leftOut.map(({ name }) => name))].map(
		(name) =>
			`${name} in ${list.format(
				boom.leftOut.filter((entry) => entry.name === name).map(({ month }) => monthName(month))
			)}`
	);

	/** Values as a multiple of the average a year ago, over the three months that growth starts from */
	function relative(values: Array<number | null>) {
		const base = values.slice(-15, -12).filter((value): value is number => value !== null);
		const average = base.reduce((total, value) => total + value, 0) / base.length;
		return values.map((value) => (value === null ? null : value / average));
	}

	function monthName(month: string, withYear = true) {
		return formatDate(`${month}-01`, { month: 'long', ...(withYear && { year: 'numeric' }) });
	}

	const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
	const percent = (value: number) => `${Math.round(value * 100)}%`;
	const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

	const lineOf = (series: MonthSeries, i: number, note?: string) => ({ ...series, color: LINE_COLORS[i], note });

	$: projectLines = boom.projects.map((series, i) => {
		const value = growth.get(series.id);
		return {
			...lineOf(
				measure === 'growth' ? { ...series, values: relative(series.values) } : series,
				i,
				value ? `${times(value)} as many` : 'no fair comparison'
			),
			main: series.id === 'obsidian'
		};
	});

	const title = 'The boom in new Obsidian plugins, in numbers | Observatory';
	$: description = `${obsidianGrowth === null ? 'New Obsidian plugin projects on GitHub, month by month.' : `New Obsidian plugin projects on GitHub reached ${times(obsidianGrowth)} last year's number in ${period}.`} See how that compares with other tools, how often code changes credit an AI tool, and why the count of new plugins makes it look even bigger.`;
</script>

<PageMeta {title} preview="The boom in new Obsidian plugins" {description} path="/boom" type="article" />

<div class="container pb-12 pt-10">
	<h1 class="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
		{boomHeadline(obsidianGrowth)}
	</h1>
	<p class="mt-3 max-w-3xl text-muted-foreground">
		{#if others.length && (obsidianGrowth ?? 0) >= 2}
			The same is happening to extensions for {list.format(others.map(({ name }) => name))}, so the
			boom is bigger than Obsidian{#if slower.length}, though {list.format(
					slower.map(({ name }) => name)
				)} grew much less{/if}.
		{/if}
		The comparison counts new public projects on GitHub from {period}.
	</p>

	<section class="mt-8" aria-labelledby="ecosystems">
		<div class="mb-5 flex flex-wrap items-center justify-between gap-3">
			<h2 id="ecosystems" class="mr-auto text-2xl font-semibold tracking-tight">
				New projects for Obsidian and other tools
			</h2>
			<SegmentedControl
				label="What to show"
				options={[
					{ value: 'growth', label: 'Growth' },
					{ value: 'projects', label: 'Projects a month' }
				]}
				bind:value={measure}
			/>
			<HelpTip
				notes={[
					`Raycast's line jumps around because it has the fewest projects${raycastNewest === null ? '' : `, ${formatCount(raycastNewest)} in ${monthName(newest)}`}.`,
					boom.leftOut.length > 0 &&
						`We leave out ${list.format(leftOut)}, because the count more than doubled from the month before. When we looked into WordPress in November 2026, a few accounts had uploaded many projects at once.`
				]}
			/>
			<ShareButton
				chart="projects"
				choice={{ measure: measure === 'growth' ? undefined : measure, hide: listHidden(projectsHidden) }}
			/>
		</div>
		<MonthLines
			{months}
			lines={projectLines}
			bind:hidden={projectsHidden}
			label="New projects for {list.format(
				boom.projects.map(({ name }) => name)
			)} in each month. The key above gives each one's growth in a year. Use the arrow keys to read single months."
			unit={measure === 'growth'
				? `New projects each month, where 1× is a tool's average from ${monthName(months[months.length - 15], false)} to ${monthName(months[months.length - 13])}`
				: 'New public GitHub projects each month'}
			format={measure === 'growth' ? (value) => `${+value.toFixed(1)}×` : formatCompact}
		/>
	</section>

	<div class="page-part grid grid-cols-1 gap-x-14 gap-y-14 lg:grid-cols-2">
		{#if creditedNow !== null}
			<section aria-labelledby="ai">
				<div class="flex items-start justify-between gap-4">
					<h2 id="ai" class="text-2xl font-semibold tracking-tight">
						More code changes credit an AI tool
					</h2>
					<div class="flex shrink-0 items-center gap-1">
						<HelpTip
							notes={[
								'The share jumps around, because one busy project can move it. Many people use AI tools without leaving a credit, so the real share made with AI is probably higher.'
							]}
						/>
						<ShareButton chart="ai" />
					</div>
				</div>
				<p class="mb-5 mt-1 text-sm text-muted-foreground">
					Of {formatCount(boom.commitCount)} public code changes that mentioned "obsidian plugin" from
					{period}, {percent(creditedNow)} named an AI tool as a co-author{#if creditedBefore !== null},
						compared with {percent(creditedBefore)} in the same months a year earlier{/if}.
				</p>
				<MonthLines
					{months}
					lines={[lineOf({ id: 'credited', name: 'Credit an AI tool', values: boom.credited }, 0)]}
					label="Share of public code changes mentioning Obsidian plugins that credit an AI tool, by month. Use the arrow keys to read single months."
					unit="Share of code changes that credit an AI tool"
					format={(value) => `${+(value * 100).toFixed(1)}%`}
					step={0.01}
				/>
			</section>
		{/if}

		<section aria-labelledby="queue">
			<div class="flex items-start justify-between gap-4">
				<h2 id="queue" class="text-2xl font-semibold tracking-tight">
					Obsidian's list makes the boom look bigger
				</h2>
				<div class="flex shrink-0 items-center gap-1">
					<HelpTip
						notes={['The waiting submissions include themes and plugins that failed the review, so fewer reached the list.']}
					/>
					<ShareButton chart="queue" choice={{ hide: listHidden(queueHidden) }} />
				</div>
			</div>
			<p class="mb-5 mt-1 text-sm text-muted-foreground">
				Obsidian added <a class="text-link" href="/new">{formatCount(listedNow)} plugins</a> from {period}, up
				from {formatCount(listedBefore)} in the same months a year earlier, but new plugins used to wait in a long queue. In May 2026 Obsidian began reviewing them automatically and
				<a class="text-link" href="https://obsidian.md/blog/future-of-plugins/"
					>went through more than 2,300 waiting submissions</a
				> in a few days.
			</p>
			<MonthLines
				{months}
				lines={[
					lineOf({ id: 'listed', name: "Added to Obsidian's list", values: boom.listed }, 1),
					lineOf({ ...obsidian, name: 'New projects on GitHub' }, 0)
				]}
				label="Plugins added to Obsidian's list and new Obsidian plugin projects on GitHub, by month. Use the arrow keys to read single months."
				unit="New plugins or projects each month"
				format={formatCompact}
				bind:hidden={queueHidden}
				mark={{ month: AUTOMATIC_REVIEW_DATE.slice(0, 7), text: 'Automatic reviews began and the queue was cleared' }}
			/>
		</section>

		{#if kitGrowth}
			<section aria-labelledby="kit">
				<div class="flex items-start justify-between gap-4">
					<h2 id="kit" class="text-2xl font-semibold tracking-tight">
						The developer kit is downloaded {times(kitGrowth)} as often
					</h2>
					<div class="flex shrink-0 items-center gap-1">
						<HelpTip
							notes={['Most downloads probably come from automated builds, so the number shows activity and not people.']}
						/>
						<ShareButton chart="kit" />
					</div>
				</div>
				<p class="mb-5 mt-1 text-sm text-muted-foreground">
					Anyone who builds an Obsidian plugin usually installs this small package first.
				</p>
				<MonthLines
					{months}
					lines={[lineOf({ id: 'kit', name: 'Downloads', values: boom.kit }, 2)]}
					label="Downloads of the obsidian package on npm, by month. Use the arrow keys to read single months."
					unit="Monthly downloads of the obsidian package on npm"
					format={formatCompact}
				/>
			</section>
		{/if}

		<section aria-labelledby="rough">
			<h2 id="rough" class="text-2xl font-semibold tracking-tight">How rough these numbers are</h2>
			<ul class="mt-3 list-disc space-y-3 pl-5 text-sm">
				<li>
					<strong>New projects</strong> are public GitHub projects whose makers gave them a label such as
					<a class="text-link" href="https://github.com/topics/obsidian-plugin">obsidian-plugin</a>.
					Many makers don't add one, and some projects are templates or tests, so trust the direction
					more than the number.
				</li>
				<li>
					<strong>AI credits</strong> come from a search for the words "obsidian plugin" in descriptions of
					code changes. The tools are Claude, Cursor, Copilot, and Codex, added together, because some leave a credit
					more often than others. The changes include work on plugins that were never published, and they can't tell you
					whether any single plugin was made with AI.
				</li>
				<li>
					<strong>Developer kit downloads</strong> can multiply for a few days without a known reason, as they
					did on November 19, 2026.
				</li>
				<li>
					<strong>Plugins added to Obsidian's list</strong> come from our own daily record of the list, so this
					count is the firmest one here. The day we first saw a plugin can be a little later than the day
					it was added.
				</li>
			</ul>
			<div class="mt-6 flex flex-wrap gap-x-6 gap-y-2">
				<a class="link-button link-button-main" href="/new">See this week's new plugins</a>
				<a class="link-button" href="/categories/ai-assistance">See the AI plugins</a>
			</div>
		</section>
	</div>
</div>
