<script lang="ts">
	import type { Plugin, Column, ColumnRenderHelpers } from '../../types';
	import { isComponentRender, isTextRender } from '../../utils/rendering';

	export let plugin: Plugin;
	export let columns: Column[];
	export let helpers: ColumnRenderHelpers;
</script>

<tr class="border-b transition-colors hover:bg-muted/50">
	{#each columns as column}
		{@const rendered = column.render(plugin, helpers)}
		<td class="p-4 align-middle [&:has([role=checkbox])]:pr-0 {column.class ?? ''}" style="width: {column.width}">
			<div class="w-full overflow-hidden">
				{#if isComponentRender(rendered)}
					<div class={rendered.wrapperClass || 'flex items-center gap-2'}>
						<svelte:component this={rendered.component} {...rendered.props} />
						{#if rendered.after}
							{#if rendered.href}
								<a href={rendered.href} class="block truncate hover:underline">{rendered.after}</a
								>
							{:else}
								<span class="block truncate">{rendered.after}</span>
							{/if}
						{/if}
					</div>
				{:else if isTextRender(rendered)}
					<div class={`${rendered.wrapperClass || ''} block truncate`}>{rendered.text}</div>
				{:else}
					<div class="block truncate">{rendered}</div>
				{/if}
			</div>
		</td>
	{/each}
</tr>
