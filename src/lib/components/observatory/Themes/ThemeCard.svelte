<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import { formatCount } from '$lib/downloads/axis';
	import { modesText, type Theme } from '$lib/themes';
	import ThemePictures from './ThemePictures.svelte';

	export let theme: Theme;
</script>

<!-- Its picture opens it, so it needs no line above -->
<article class="link-card flex flex-col border-t-0 py-3">
	<div class="h-24 overflow-hidden rounded-lg border"><ThemePictures {theme} /></div>
	<div class="flex flex-1 flex-col pt-3">
		<h3 class="font-medium leading-6">
			<a class="cover-link text-link" href="/themes/{theme.id}">{theme.name}</a>
		</h3>
		<p class="truncate text-sm text-muted-foreground">
			by <span class="relative"><MakerName name={theme.author} maker={theme.maker} /></span>
		</p>
		<p class="mt-2 text-sm tabular-nums">
			{theme.downloads === null ? 'No count yet' : `${formatCount(theme.downloads)} downloads`}
			<span class="text-muted-foreground">· {modesText(theme.modes)}</span>
		</p>
	</div>
</article>
