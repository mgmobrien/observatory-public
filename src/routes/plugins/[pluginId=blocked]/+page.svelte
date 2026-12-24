<script lang="ts">
	// A plugin that Observatory leaves out keeps this page: a notice and a few facts, and nothing
	// that would lead someone to install it. See docs/blocked-plugins.md.
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { noticeSummary } from '$lib/blocked-plugins';
	import { formatDay } from '$lib/departed-plugins';
	import type { PageData } from './$types';

	export let data: PageData;

	$: ({ id, notice, facts, earlier } = data);
	$: title = `${facts.name} | Observatory`;
	$: summary = notice
		? noticeSummary(notice)
		: `${facts.name} is an Obsidian plugin that Observatory leaves out of its lists and charts.`;
</script>

<PageMeta {title} description={summary} path="/plugins/{id}" />
<svelte:head>
	<link rel="alternate" type="text/markdown" href="/plugins/{id}.md" />
</svelte:head>

<div class="container max-w-3xl space-y-8 pb-12 pt-8">
	<h1 class="text-2xl font-semibold tracking-tight">{facts.name}</h1>

	{#if notice}
		<section class="space-y-3" data-testid="notice">
			<p>
				We don't list this plugin, because it's an uncredited clone of
				<a class="text-link" href="/plugins/{notice.original.id}">{notice.original.name}</a>.
				{#if notice.weMakeIt}We make {notice.original.name}, as well as this site.{/if}
			</p>
			<div class="space-y-2 text-sm text-muted-foreground">
				{#each notice.evidence as { text, links }}
					<p>
						{text}
						{#each links as link, i}{i ? ', ' : ''}<a
								class="text-link"
								rel="nofollow"
								href={link.url}>{link.text}</a
							>{/each}
					</p>
				{/each}
				<p>
					Checked on {formatDay(notice.checked)}, for version {notice.version}. If this is wrong or
					has changed, <a class="text-link" href="/requests">tell us</a>.
				</p>
			</div>
		</section>
	{:else}
		<p>We leave this plugin out of our lists, charts and totals.</p>
	{/if}

	<section>
		<h2 class="sr-only">Basic facts</h2>
		<dl class="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-[max-content_1fr]">
			<dt class="text-muted-foreground">Published by</dt>
			<dd>{facts.author || 'Unknown'}</dd>
			{#if facts.repo}
				<dt class="text-muted-foreground">Code</dt>
				<dd>
					<a class="text-link break-all" rel="nofollow" href="https://github.com/{facts.repo}"
						>github.com/{facts.repo}</a
					>
				</dd>
			{/if}
			<dt class="text-muted-foreground">In Obsidian's list</dt>
			<dd>
				{facts.lastListed
					? `From ${formatDay(facts.firstListed)} to ${formatDay(facts.lastListed)}`
					: `Since ${formatDay(facts.firstListed)}`}
			</dd>
			{#if facts.totalDownloads !== null}
				<dt class="text-muted-foreground">Reported downloads</dt>
				<dd>{facts.totalDownloads.toLocaleString('en-US')} in total</dd>
			{/if}
			{#if earlier.length}
				<dt class="text-muted-foreground">Earlier listings</dt>
				<dd>
					{#each earlier as { name, firstListed, lastListed }}
						<p>
							{name}, from {formatDay(firstListed)}{lastListed
								? ` to ${formatDay(lastListed)}`
								: ''}
						</p>
					{/each}
				</dd>
			{/if}
		</dl>
	</section>
</div>
