<script lang="ts">
    import type { Plugin } from '../../types';
    export let plugin: Plugin;
    export let selectedTags: string[] = [];
    export let limit: number = 3;
</script>

<div class="text-sm">
    {#each plugin.tags.slice(0, limit) as tag}
        <span class={selectedTags.includes(tag) ? 'font-medium text-primary' : ''}>
            {tag}{#if tag !== plugin.tags[plugin.tags.length - 1]}, {/if}
        </span>
    {/each}
    {#if plugin.tags.length > limit}
        <span class="text-muted-foreground">+{plugin.tags.length - limit}</span>
    {/if}
</div>
