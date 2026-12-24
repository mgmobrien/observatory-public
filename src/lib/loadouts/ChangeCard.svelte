<script lang="ts">
	import { ArrowRight } from 'lucide-svelte';
	import { sourceDate, type Change, type Source } from './people';

	export let change: Change;
	export let source: Source;
	/** Shown on the page that lists everyone's changes. */
	export let person: { id: string; name: string } | undefined = undefined;
</script>

<div class="rounded-lg border bg-card p-5">
	<p class="text-sm text-muted-foreground">
		{#if person}<a class="font-medium text-foreground underline-offset-4 hover:underline" href="/loadouts/{person.id}">{person.name}</a> · {/if}{change.job}
	</p>
	<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold">
		<span class="text-muted-foreground line-through decoration-1">
			{#if change.fromPlugin}<a href="/plugins/{change.fromPlugin}">{change.from}</a>{:else}{change.from}{/if}
		</span>
		{#if change.to}
			<ArrowRight class="h-4 w-4 shrink-0" aria-label="replaced by" />
			<span>
				{#if change.toPlugin}<a class="underline-offset-4 hover:underline" href="/plugins/{change.toPlugin}">{change.to}</a>{:else}{change.to}{/if}
			</span>
		{:else}
			<span class="text-sm font-normal text-muted-foreground">Stopped using it</span>
		{/if}
	</div>
	<p class="mt-3 text-sm">{change.reason ?? 'No reason given.'}</p>
	<p class="mt-3 text-xs text-muted-foreground">Source: <a class="underline underline-offset-4" href={source.url}>{sourceDate(source)}</a></p>
</div>
