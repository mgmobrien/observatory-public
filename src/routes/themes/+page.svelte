<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import ThemesPage from '$lib/components/observatory/Themes/ThemesPage.svelte';
	import { formatCompact, formatCount } from '$lib/downloads/axis';

	export let data;

	$: [first, second, third] = data.themes;
	$: description = `${first.name}, ${second.name} and ${third.name} are the most downloaded of ${formatCount(data.total)} Obsidian themes. Compare them by downloads, by color, and by dark or light mode.`;
</script>

<PageMeta title="Best Obsidian themes by downloads and color | Observatory" {description} path="/themes" />

<ThemesPage {data}>
	<svelte:fragment slot="title">
		{first.name} is the most downloaded of {formatCount(data.total)} Obsidian themes
	</svelte:fragment>
	It has {formatCompact(first.downloads ?? 0)} downloads, ahead of <a class="text-link" href="/themes/{second.id}">{second.name}</a> with
	{formatCompact(second.downloads ?? 0)} and <a class="text-link" href="/themes/{third.id}">{third.name}</a> with {formatCompact(third.downloads ?? 0)}.
</ThemesPage>
