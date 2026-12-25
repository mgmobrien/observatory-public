<script lang="ts">
	import { page } from '$app/stores';
	import Dome from '$lib/components/site/Dome.svelte';
	import ModeToggle from './mode-toggle.svelte';
	import SiteMenu from './site-menu.svelte';
	import Search from '$lib/components/observatory/ObservatoryHeader/components/Search/Search.svelte';
	import { isMenuPage, pinnedPages, trailFor } from '$lib/navigation';
	import { pagePath } from '$lib/share';

	const WHEN = { always: '', phone: 'max-[374px]:hidden', wide: 'max-lg:hidden' };

	// A page below one in the menu, such as a plugin's, marks the one it belongs to
	$: trail = $page.error ? null : trailFor($page.route.id, pagePath($page.url.pathname), $page.data);
	$: current = trail?.crumbs.map(({ path }) => path).findLast(isMenuPage);

	let scrollY = 0;
</script>

<svelte:window bind:scrollY />

<header class="sticky top-0 z-50 w-full border-b border-transparent" class:scrolled={scrollY > 0}>
	<div class="container flex h-14 max-w-screen-2xl items-center">
		<a href="/" class="flex items-center space-x-1.5 sm:space-x-2">
			<Dome class="h-5 w-5" aria-label="Observatory" />
			<span class="text-sm font-bold max-[479px]:sr-only sm:text-base">Observatory</span>
		</a>

		<nav
			aria-label="Main"
			class="ml-3 flex items-center gap-x-3 text-[13px] sm:ml-6 sm:gap-x-4 sm:text-sm"
		>
			{#each pinnedPages as { path, label, pinned }}
				<a
					href={path}
					aria-current={path === current ? 'true' : undefined}
					class="transition-colors hover:text-foreground/80 {WHEN[pinned ?? 'wide']} {path === current ? 'font-medium text-foreground' : 'text-muted-foreground'}"
				>
					{label}
				</a>
			{/each}
			<SiteMenu {current} />
		</nav>

		<div class="ml-2 flex flex-1 items-center justify-end gap-2">
			<Search />
			<ModeToggle />
		</div>
	</div>
</header>

<style>
	/* At the top of a page the words stand on the sky. A bar of glass comes in behind them as soon as
	   the page moves under them. It is a layer of its own, so that nothing else moves or fades. */
	header::before {
		content: '';
		position: absolute;
		inset: 0 0 -1px;
		z-index: -1;
		border-bottom: 1px solid hsl(var(--border) / 0.4);
		background: hsl(var(--background) / 0.6);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
		opacity: 0;
		transition: opacity 0.25s;
	}
	header.scrolled::before {
		opacity: 1;
	}
	/* Follows the scrolling itself where the browser can, which also works before the scripts load */
	@supports (animation-timeline: scroll()) {
		header::before {
			animation: appear linear both;
			animation-timeline: scroll(root);
			animation-range: 0 24px;
		}
	}
	@keyframes appear {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	/* An open menu hangs from a solid bar */
	:global(header:has(details[open]))::before {
		animation: none;
		opacity: 1;
		background: hsl(var(--background));
	}
	@supports not (backdrop-filter: blur(8px)) {
		header::before {
			background: hsl(var(--background) / 0.95);
		}
	}
	/* Without scripts, a browser that can't follow the scrolling keeps the bar */
	@media (scripting: none) {
		header::before {
			opacity: 1;
		}
	}
</style>
