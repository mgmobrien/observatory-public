<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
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

	<div class="page-part">
		<PluginTrends
			title="Most popular plugins"
			shareOf="all plugins"
			trends={week.trends}
			colors={leaderColors(week.trends.leaders)}
			explain={false}
		/>
	</div>

	<p class="mt-16 max-w-3xl text-sm text-muted-foreground">
		Obsidian counts every download, including updates, so these are not the number of people using a plugin. The
		<a class="text-link" href="/categories">leaders in each category</a> have pages of their own, and the numbers are
		there <a class="text-link" href="/data">as JSON and Markdown</a>.
	</p>
</div>
