<script lang="ts">
	import type { Plugin } from '../../types';
	export let plugin: Plugin;
	export let href: string | undefined = undefined;
	export let colorDot: string | undefined = undefined;
</script>

<div class="flex items-center gap-2">
	{#if colorDot}
		<div class="h-2 w-2 rounded-full" style="background-color: {colorDot}" />
	{/if}
	<a
		{href}
		class="group text-link block truncate font-medium"
	>
		{plugin.name}
		<span class="ml-1 inline-block opacity-0 transition-opacity group-hover:opacity-100"> → </span>
	</a>
</div>
