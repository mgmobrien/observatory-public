<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import '../styles/globals.css';
	import ObservatoryHeader from '$lib/components/site/observatory-header.svelte';
	import ObservatoryFooter from '$lib/components/site/observatory-footer.svelte';
	import LoadingBar from '$lib/components/site/loading-bar.svelte';
	import ChartTip from '$lib/downloads/ChartTip.svelte';
	import Breadcrumbs from '$lib/components/site/breadcrumbs.svelte';
	import Backdrop from '$lib/sky/Backdrop.svelte';
	import MoonButton from '$lib/sky/MoonButton.svelte';
	import { pagePath } from '$lib/share';
	import { ModeWatcher } from 'mode-watcher';

	// Tells Plausible that a page held someone's attention for 30 seconds, so the
	// visit isn't counted as a bounce. It uses no cookies and sends no identifiers.
	const READ_SECONDS = 30;
	const ANSWER_PAGE = /^\/(plugins|makers|categories|themes|reports|loadouts|guides)\/.+/;
	let secondsVisible = 0;

	afterNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) secondsVisible = 0;
	});

	onMount(() => {
		const timer = setInterval(() => {
			if (document.visibilityState !== 'visible' || ++secondsVisible !== READ_SECONDS) return;
			if (ANSWER_PAGE.test(pagePath(location.pathname))) (window as any).plausible?.('Read for 30 seconds');
		}, 1000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<script async src="https://plausible.io/js/pa-Hj3iyBaGuCu5-8cvf3u53.js"></script>
	<script>
		window.plausible =
			window.plausible ||
			function () {
				(window.plausible.q = window.plausible.q || []).push(arguments);
			};
		plausible.init = plausible.init || function (i) {
			plausible.o = i || {};
		};
		// Changing a chart puts it into the address, which is still a visit to the same page.
		// Only a link that led straight to a chart counts under the chart's address.
		window.arrivedAt = location.pathname;
		// The part after "#" can hold the plugins someone follows, which stay in their browser
		plausible.init({
			transformRequest: function (request) {
				request.u = request.u.split('#')[0];
				// A link to one of our forms can hold what someone wrote. Only which form it is gets counted.
				if (request.p && typeof request.p.url === 'string' && request.p.url.includes('/issues/new?')) {
					var form = new URL(request.p.url);
					var fields = ['template', 'plugin'].filter(function (name) {
						return form.searchParams.has(name);
					});
					request.p.url =
						form.origin +
						form.pathname +
						'?' +
						fields
							.map(function (name) {
								return name + '=' + encodeURIComponent(form.searchParams.get(name));
							})
							.join('&');
				}
				// Our own page, where nothing is anyone's business but ours
				if (location.pathname === '/inbox') return null;
				var address = new URL(request.u);
				if (address.pathname !== arrivedAt && /\/chart\/[a-z-]+$/.test(address.pathname)) {
					address.pathname = address.pathname.replace(/\/chart\/[a-z-]+$/, '');
					request.u = address.href;
				}
				// Links there lead to those plugins, so clicks on them aren't counted either
				if (
					location.pathname === '/following' &&
					request.n !== 'pageview' &&
					request.n !== 'engagement'
				) {
					return null;
				}
				return request;
			}
		});
	</script>
</svelte:head>

<ModeWatcher />
<LoadingBar />
<a
	href="#main"
	class="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:p-4 focus:bg-background focus:text-foreground"
>
	Skip to content
</a>
<div class="relative flex min-h-screen flex-col">
	<Backdrop />
	<ObservatoryHeader />
	<Breadcrumbs />
	<main id="main" class="flex-1">
		<slot />
	</main>
	<ObservatoryFooter />
	<MoonButton />
</div>
<ChartTip />
