<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import PluginTrends from '$lib/components/observatory/PluginTrends/PluginTrends.svelte';
	import LeadersReplay from '$lib/components/observatory/LeadersReplay/LeadersReplay.svelte';
	import { formatCount, longDate } from '$lib/downloads/axis';
	import { leaderColors } from '$lib/downloads/colors';
	import { sumRange } from '$lib/downloads/series';

	export let data;

	$: ({ trends, replay } = data);
	$: colors = leaderColors(trends.leaders);
	$: leader = trends.plugins.find(({ id }) => id === trends.leaders.year[0]);

	const title = 'Most popular Obsidian plugins by downloads | Observatory';
	$: description = leader
		? `${leader.name} had the most downloads of any Obsidian plugin in the 12 months to ${longDate(trends.end)}, with ${formatCount(sumRange(leader.series, 'year').value ?? 0)}. Compare the leaders over a week, a month, a year or all time.`
		: 'Compare the most downloaded Obsidian plugins over a week, a month, a year or all time.';
</script>

<PageMeta {title} {description} path="/leaders" />

<div class="container pb-12 pt-10">
	<PluginTrends
		title="The most downloaded Obsidian plugins"
		level={1}
		shareOf="all plugins"
		{trends}
		{colors}
	/>
	<div class="page-part">
		<LeadersReplay title="Watch the top plugins change places" source="all" opening={replay} />
	</div>
	<div class="mt-8 flex flex-wrap gap-x-6 gap-y-2">
		<a class="link-button" href="/categories">See the leaders in each category</a>
		<a class="link-button" href="/plugins">Browse all plugins</a>
	</div>
</div>
