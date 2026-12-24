<script lang="ts">
	import type { ListStatCard, TitleWithLink } from '../types';
	import { Card } from '$lib/components/ui/card';
	import StatValue from './StatValue.svelte';

	export let card: ListStatCard;

	function isTitleWithLink(title: string | TitleWithLink): title is TitleWithLink {
		return typeof title === 'object' && 'text' in title;
	}
</script>

<Card class="h-full bg-accent/40">
	<div class="flex h-full flex-col p-6">
		<h2 class="pb-6 text-sm font-medium text-muted-foreground">
			{#if isTitleWithLink(card.title)}
				{card.title.text}
				<a href={card.title.link?.href} class="text-muted-foreground hover:underline">
					{card.title.link?.text}
				</a>
			{:else}
				{card.title}
			{/if}
		</h2>

		<div class="space-y-3">
			{#each card.items as item, i}
				{#if item.href}
					<a href={item.href} data-sveltekit-reload class="group flex items-center justify-between">
						<div class="flex items-center gap-2">
							{#if card.showRank}
								<span class="text-sm text-muted-foreground">{i + 1}.</span>
							{/if}
							<span class="text-sm font-medium text-foreground group-hover:underline">
								{item.label}
							</span>
						</div>
						<span class="text-sm text-muted-foreground">
							{#if item.prefix}{item.prefix}{/if}<StatValue
								value={item.value}
							/>{#if item.suffix}{item.suffix}{/if}
						</span>
					</a>
				{:else}
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-2">
							{#if card.showRank}
								<span class="text-sm text-muted-foreground">{i + 1}.</span>
							{/if}
							<span class="text-sm font-medium text-muted-foreground">
								{item.label}
							</span>
						</div>
						<span class="text-sm text-muted-foreground">
							{#if item.prefix}{item.prefix}{/if}<StatValue
								value={item.value}
							/>{#if item.suffix}{item.suffix}{/if}
						</span>
					</div>
				{/if}
			{/each}
		</div>
	</div>
</Card>
