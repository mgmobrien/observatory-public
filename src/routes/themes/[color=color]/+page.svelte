<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import ThemesPage from '$lib/components/observatory/Themes/ThemesPage.svelte';
	import { formatCompact, formatCount } from '$lib/downloads/axis';

	export let data;

	$: ({ family } = data);
	$: own = data.themes.filter((theme) => theme.family === family.id);
	$: [first, second, third] = own;
	$: description = `${formatCount(own.length)} Obsidian themes with ${family.id} as their main color, by downloads. ${first.name}, ${second.name} and ${third.name} lead. See each one's colors in dark and light mode.`;
</script>

<PageMeta
	title="{family.name} Obsidian themes by downloads | Observatory"
	{description}
	path="/themes/{family.id}"
/>

<ThemesPage {data} {family}>
	<svelte:fragment slot="title">
		{first.name} is the most downloaded of {formatCount(own.length)}
		{family.id} Obsidian themes
	</svelte:fragment>
	It has {formatCompact(first.downloads ?? 0)} downloads, ahead of <a class="text-link" href="/themes/{second.id}">{second.name}</a> with
	{formatCompact(second.downloads ?? 0)} and <a class="text-link" href="/themes/{third.id}">{third.name}</a> with {formatCompact(third.downloads ?? 0)}.
</ThemesPage>
