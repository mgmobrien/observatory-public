<script lang="ts">
	// One plugin in a list of places to go: its name, what it does, and its last six months
	import { describeWeek } from '$lib/downloads/axis';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { weekLink } from '$lib/downloads/week-link';
	import type { NextPlugin } from '$lib/next-plugins';

	export let plugin: NextPlugin;
	export let dataDate: string;
	export let note: string;

	$: ({ id, name, description, weeks } = plugin);
</script>

<li class="link-card flex items-center gap-4 p-4">
	<div class="min-w-0 flex-1">
		<a class="text-link cover-link break-words font-semibold" href="/plugins/{id}">{name}</a>
		<p class="mt-0.5 line-clamp-2 break-words text-sm text-muted-foreground">{description}</p>
		<p class="mt-1 text-sm tabular-nums">{note}</p>
	</div>
	{#if weeks.filter((week) => week !== null).length > 1}
		<div class="relative z-10">
			<Sparkline
				counts={weeks}
				width={88}
				height={40}
				describe={(index) => ({
					...describeWeek(weeks[index], dataDate, weeks.length - 1 - index),
					hint: `Open ${name}`
				})}
				href={(index) => `/plugins/${id}${weekLink(dataDate, weeks.length - 1 - index)}`}
			/>
		</div>
	{/if}
</li>
