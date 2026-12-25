<script lang="ts">
	// What a plugin won, or a maker's plugins, and the way to the badge
	import Award from 'lucide-svelte/icons/award';
	import { awardPath, monthName, type PluginAward } from '$lib/awards';
	import { formatCount } from '$lib/downloads/axis';

	/** The one to show first, first */
	export let awards: PluginAward[];

	let all = false;
	$: shown = all ? awards : awards.slice(0, 1);
	$: more = awards.length - shown.length;
</script>

<div class="flex items-start gap-2" data-testid="plugin-awards">
	<Award class="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
	<ul class="min-w-0">
		{#each shown as { month, id, job, plugins, plugin }, i (month + id)}
			<li>
				{plugin ? `${plugin}: ` : ''}<a class="text-link font-semibold" href={awardPath(month, id)}
					>1st of {formatCount(plugins)} Obsidian plugins for {job}</a
				>
				by downloads in {monthName(month)}{#if !i && more},
					<button type="button" class="text-link" on:click={() => (all = true)}
						>and {more} more {more === 1 ? 'award' : 'awards'}</button
					>{/if}.
				<a class="text-link whitespace-nowrap" href="{awardPath(month, id)}#badge">Get the badge</a>
			</li>
		{/each}
	</ul>
</div>
