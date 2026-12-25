<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import type { Plugin } from '../types';

	export let plugin: Plugin;
</script>

<div class="min-w-0">
	<a class="text-link text-base font-medium" href="/plugins/{plugin.id}">{plugin.name}</a>
	{#if plugin.author}<span class="text-xs text-muted-foreground">by <MakerName name={plugin.author} maker={plugin.maker} /></span>{/if}
	<p class="mt-0.5 line-clamp-2 text-muted-foreground">{plugin.description}</p>
</div>
