<script lang="ts">
	import { describeWeek, formatCount, shortDate } from '$lib/downloads/axis';
	import { percentText } from '$lib/downloads/change';
	import Sparkline from '$lib/downloads/Sparkline.svelte';
	import { weekLink } from '$lib/downloads/week-link';
	import type { SubcategoryPlugin } from '$lib/subcategory-page';

	export let plugin: SubcategoryPlugin;
	export let dataDate: string;

	$: ({ id, name, description, week, change, weeks, version } = plugin);
</script>

<article class="link-card flex h-full flex-col p-4">
	<h3 class="font-semibold">
		<a class="text-link cover-link break-words" href="/plugins/{id}">{name}</a>
	</h3>
	<p class="mt-1 text-sm text-muted-foreground">{description}</p>
	<p class="mb-4 mt-1 text-xs text-muted-foreground">
		{version ? `Latest version ${shortDate(version)}` : ''}
	</p>
	<div class="mt-auto flex items-end justify-between gap-3">
		<p class="text-xs text-muted-foreground">
			<span class="block text-xl font-semibold leading-tight tabular-nums text-foreground"
				>{week === null ? 'Not counted' : formatCount(week)}</span
			>
			downloads this week{change === null
				? ''
				: `, ${percentText(change)}${change >= 10 ? ' last week' : ''}`}
		</p>
		{#if weeks.filter((count) => count !== null).length > 1}
			<div class="relative z-10">
				<Sparkline
					counts={weeks}
					width={96}
					height={36}
					describe={(index) => ({
						...describeWeek(weeks[index], dataDate, weeks.length - 1 - index),
						hint: `Open ${name}`
					})}
					href={(index) => `/plugins/${id}${weekLink(dataDate, weeks.length - 1 - index)}`}
				/>
			</div>
		{/if}
	</div>
</article>
