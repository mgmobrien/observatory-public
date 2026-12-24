<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import SearchOrAsk from '$lib/components/observatory/SearchOrAsk/SearchOrAsk.svelte';
	import { guideBySlug, type SourceGroup } from './guides';

	export let slug: string;
	export let sources: SourceGroup[];

	$: guide = guideBySlug(slug);
</script>

<PageMeta
	title="{guide.title} | Observatory"
	description={guide.answer}
	path="/guides/{guide.slug}"
	type="article"
/>

<article class="guide container max-w-[1240px] pb-14 pt-8">
	<h1>{guide.title}</h1>
	<p class="lead"><slot name="lead" /></p>
	<p class="small">
		Checked {guide.checked}. <a href="#sources">See the sources</a>
	</p>

	<slot />

	<h2 id="sources">Sources</h2>
	<div class="sources">
		{#each sources as group}
			<div>
				<h3>{group.name}</h3>
				<ul>
					{#each group.links as [label, url]}
						<li><a href={url}>{label}</a></li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
	<p class="small mt-10">
		Observatory is made by System 3, the company behind Relay. Relay is listed and judged by the
		same rules as every other plugin.
	</p>
</article>

<!-- Outside the article, whose styles are for its text -->
<section class="container max-w-[1240px] pb-14">
	<div class="max-w-2xl">
		<h2 class="mb-3 text-xl font-semibold">Did this leave a question open?</h2>
		<SearchOrAsk id="guide-search" />
	</div>
</section>

<style lang="postcss">
	/* The guides are written as plain HTML inside this layout, so it styles their tags. */
	.guide {
		font-size: 17px;
		line-height: 1.55;
	}
	.guide h1 {
		margin: 0 0 12px;
		max-width: 900px;
		font-size: clamp(32px, 5vw, 50px);
		font-weight: 600;
		line-height: 1.06;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	.guide :global(h2) {
		margin: 56px 0 12px;
		font-size: 26px;
		font-weight: 600;
		line-height: 1.15;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.guide :global(h3) {
		margin: 0 0 6px;
		font-size: 18px;
		font-weight: 600;
	}
	.guide :global(p) {
		max-width: 680px;
	}
	.guide :global(p:not(:last-child)) {
		margin-bottom: 14px;
	}
	.guide .lead {
		max-width: 780px;
		font-size: 20px;
		line-height: 1.45;
	}
	.guide :global(.small) {
		font-size: 14px;
		color: hsl(var(--muted-foreground));
	}
	.guide :global(a) {
		@apply text-emerald-700 underline underline-offset-4 dark:text-emerald-400;
		text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
	}
	.guide :global(a:hover) {
		text-decoration-color: currentColor;
	}
	.guide :global(ul) {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 20px;
		list-style: disc;
	}
	.guide :global(li) {
		margin: 6px 0;
	}
	.guide :global(code),
	.guide :global(pre) {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 14px;
	}
	.guide :global(code) {
		padding: 1px 5px;
		border-radius: 4px;
		background: hsl(var(--muted));
		overflow-wrap: anywhere;
	}
	.guide :global(pre) {
		margin-bottom: 14px;
		padding: 14px 16px;
		overflow-x: auto;
		border-radius: 8px;
		background: hsl(var(--muted));
		line-height: 1.5;
	}
	.guide :global(pre.wrap) {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.guide :global(figure) {
		margin-top: 26px;
	}
	.guide :global(figcaption) {
		margin-top: 10px;
	}
	.guide :global(.picture) {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px 28px;
		padding: clamp(14px, 2.5vw, 28px);
		border-radius: 14px;
		@apply bg-zinc-100 dark:bg-zinc-900;
	}
	.guide :global(.panel) {
		padding: 18px 20px;
		border: 1px solid hsl(var(--border));
		border-radius: 10px;
		background: hsl(var(--card));
		font-size: 15px;
	}
	.guide :global(.panel .heading) {
		margin: 0 0 6px;
		font-size: 15px;
		font-weight: 600;
	}
	.guide :global(.three) {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px 44px;
	}
	.guide :global(.picks) {
		margin-top: 44px;
	}
	.guide :global(.picks h2) {
		margin-top: 0;
		font-size: 24px;
	}
	.guide :global(.task) {
		display: flex;
		align-items: baseline;
		gap: 9px;
		padding: 3px 0;
	}
	.guide :global(.task)::before {
		content: '';
		flex: none;
		width: 13px;
		height: 13px;
		border: 1.5px solid hsl(var(--muted-foreground));
		border-radius: 4px;
		transform: translateY(2px);
	}
	.guide :global(.green) {
		@apply bg-emerald-100 dark:bg-emerald-950;
	}
	.guide :global(.orange) {
		@apply bg-orange-100 dark:bg-orange-950;
	}
	.guide :global(.green),
	.guide :global(.orange) {
		padding: 10px 12px;
		border-radius: 8px;
	}
	.guide :global(.green small) {
		@apply text-emerald-800 dark:text-emerald-300;
	}
	.guide :global(.orange small) {
		@apply text-orange-800 dark:text-orange-300;
	}
	.guide :global(small) {
		display: block;
		margin-top: 8px;
		font-size: 13px;
		font-weight: 600;
	}
	.guide :global(.fields) {
		display: grid;
		grid-template-columns: 84px minmax(0, 1fr);
		gap: 2px 10px;
	}
	.guide :global(.fields span:nth-child(odd)) {
		color: hsl(var(--muted-foreground));
	}
	.guide :global(.green .fields span:nth-child(odd)) {
		@apply text-emerald-800 dark:text-emerald-300;
	}
	.guide :global(.orange .fields span:nth-child(odd)) {
		@apply text-orange-800 dark:text-orange-300;
	}
	.sources {
		columns: 3 260px;
		column-gap: 44px;
		font-size: 15px;
	}
	.sources div {
		margin-bottom: 22px;
		break-inside: avoid;
	}
	.sources h3 {
		font-size: 15px;
	}
	.sources ul {
		padding: 0;
		list-style: none;
	}
	.sources li {
		margin: 4px 0;
	}
	@media (max-width: 860px) {
		.guide :global(.picture),
		.guide :global(.three) {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
