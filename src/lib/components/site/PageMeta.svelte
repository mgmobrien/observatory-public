<script lang="ts">
	// The title, the description, and what a chat app shows for a link to the page. Every page uses
	// it once, and nothing else writes these tags: most apps take the first picture they find.
	import { browser, version } from '$app/environment';
	import { SITE, chartPath, picturePath, readChartPath, readChoice } from '$lib/share';

	export let title: string;
	export let description: string;
	/** The page's own address, such as /plugins/dataview */
	export let path: string;
	/** What a link preview says as its headline, when the title has more words for people who search */
	export let preview = '';
	export let type: 'website' | 'article' | 'profile' = 'website';
	// An app that runs the page's scripts still gets the picture of the chart the link led to
	const opened = browser ? readChartPath(location.pathname) : null;
	const choice = browser ? readChoice(new URLSearchParams(location.search)) : {};
	$: chart = opened && opened.page === path ? opened.chart : undefined;
	// Without the name of the site, which stands beside it already
	$: heading = preview || title.replace(/ \| Observatory$/, '');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{SITE}{path === '/' ? '' : path}" />
	<meta property="og:site_name" content="Observatory" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={heading} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{SITE}{chart ? chartPath(path, chart, choice) : path === '/' ? '' : path}" />
	<meta property="og:image" content="{SITE}{picturePath(path, chart, chart ? choice : {}, version.slice(0, 8))}" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={heading} />
	<!-- X reads the rest from the tags above -->
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
