<script lang="ts">
	import { page } from '$app/stores';

	$: missing = $page.status === 404;
	$: heading = missing ? 'We have no page at this address' : 'This page is not working right now';
</script>

<svelte:head>
	<title>{missing ? 'Page not found' : 'Something went wrong'} | Observatory</title>
</svelte:head>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-bold tracking-tight">{heading}</h1>
	<p class="mt-3 max-w-2xl text-muted-foreground">
		{#if missing}
			The address may have a typing mistake in it. If you were looking for a plugin, you can search
			for it by name. If you expected something here,
			<a href="/requests" class="text-link">tell us what you were looking for</a>. AI agents can
			<a href="/requests#agents" class="text-link">send us a message</a> too.
		{:else}
			The problem is on our side, so please try again in a minute. If it keeps
			happening, <a href="/requests" class="text-link">tell us what you were doing</a>.
		{/if}
	</p>
	<div class="mt-6 flex flex-wrap gap-x-6 gap-y-2">
		<a href="/plugins" class="link-button link-button-main">Search the plugins</a>
		<a href="/categories" class="link-button">Browse the categories</a>
	</div>
</div>
