<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import PluginSummary from '$lib/components/observatory/PluginSummary/PluginSummary.svelte';
	import PluginTrends from '$lib/components/observatory/PluginTrends/PluginTrends.svelte';
	import WeekOpening from '$lib/components/observatory/WeekOpening/WeekOpening.svelte';
	import { leaderColors } from '$lib/downloads/colors';

	export let data;

	$: ({ week, summary, pluginCount } = data);

	const title = 'This week in Obsidian plugins | Observatory';
	const description =
		'Which Obsidian plugins gained or lost the most downloads this week, which ones lead, and what is new or updated. Updated daily.';
</script>

<PageMeta {title} {description} path="/this-week" />

<div class="container pb-6 pt-10">
	<WeekOpening week={summary} changes={week.changes} {pluginCount} />

	<div class="space-y-16 pt-16">
		<PluginTrends
			title="Most popular plugins"
			shareOf="all plugins"
			trends={week.trends}
			colors={leaderColors(week.trends.leaders)}
			explain={false}
		/>
		<PluginSummary {week} />
	</div>
</div>
