<script lang="ts">
  import type { Plugin } from '../../types';
  export let plugin: Plugin;
  export let href: string | undefined = undefined;
  /** Background class matching the plugin's line in the chart, when it has one */
  export let colorClass: string | undefined = undefined;
  export let isVisible: boolean | undefined = undefined;
  export let onToggle: (() => void) | undefined = undefined;
</script>

<div class="flex items-center gap-2">
  {#if onToggle !== undefined}
    <button
      type="button"
      class="h-4 w-7 shrink-0 rounded-full transition-colors duration-200 {isVisible
        ? colorClass
        : 'bg-foreground/15 hover:bg-foreground/30'}"
      aria-pressed={isVisible}
      aria-label="Show {plugin.name} in the chart"
      on:click={onToggle}
    />
  {/if}
  <a
    {href}
    class="group text-link block truncate font-medium"
  >
    {plugin.name}
    <span class="ml-1 inline-block opacity-0 transition-opacity group-hover:opacity-100"> → </span>
  </a>
</div>
