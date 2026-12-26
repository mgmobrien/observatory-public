<script lang="ts">
	import { page } from '$app/stores';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import { breadcrumbSchema, trailFor, type Trail } from '$lib/navigation';
	import { pagePath } from '$lib/share';
	import ShareButton from './share/ShareButton.svelte';

	/** The list in /following stays in the visitor's browser, so its address says nothing to others.
	 * On an award's page, what people share is the badge, and it has its own button. */
	const NOT_SHARED = ['/following', '/awards/[month]/[fieldId]'];

	let trail: Trail | null;
	/** Directly below the homepage, the bar at the top already says where you are */
	$: shows = !!trail && ($page.error || trail.crumbs.length > 2);
	$: trail = $page.error
		? {
				crumbs: [
					{ label: 'Home', path: '/' },
					{ label: $page.status === 404 ? 'Page not found' : 'Error', path: '' }
				],
				width: ''
			}
		: trailFor($page.route.id, pagePath($page.url.pathname), $page.data);
</script>

<svelte:head>
	{#if trail && !$page.error}
		{@html `<script type="application/ld+json">${breadcrumbSchema(trail.crumbs)}</script>`}
	{/if}
</svelte:head>

{#if trail}
	<div data-breadcrumbs class:alone={!shows} class="container flex items-center justify-between gap-4 {shows ? '-mb-3 pt-4' : 'relative z-10 h-0'} {trail.width}">
	<nav aria-label="Breadcrumbs" class={shows ? 'min-w-0' : 'sr-only'}>
		<ol class="flex items-center gap-1 text-sm">
			{#each trail.crumbs as { label, path }, i}
				{@const last = i === trail.crumbs.length - 1}
				<li class="flex items-center gap-1 {last ? 'min-w-0' : 'shrink-0'}">
					{#if i}
						<ChevronRight class="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
					{/if}
					{#if last}
						<span class="truncate py-1 text-muted-foreground" aria-current="page">{label}</span>
					{:else}
						<a href={path} class="py-1 text-muted-foreground hover:text-foreground hover:underline">{label}</a>
					{/if}
				</li>
			{/each}
		</ol>
	</nav>
	{#if !$page.error && !NOT_SHARED.includes($page.route.id ?? '')}<div class={shows ? '' : 'absolute right-4 top-8 sm:right-8'}><ShareButton /></div>{/if}
	</div>
{/if}

<style>
	/* Without the trail, the share button stands beside the page's title, which must not run under it */
	.alone:global(:has(button) + main h1) {
		padding-right: 3rem;
	}
	@media (max-width: 639px) {
		.alone:global(:has(button) + main h1 + p) {
			padding-right: 3rem;
		}
	}
</style>
