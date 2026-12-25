<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { onMount } from 'svelte';
	import { PageHeader } from '$lib/components/observatory/PageHeader';
	import { CONTACT_EMAIL, OWNER_KEY, makerPath, ownershipEmail, ownershipLine } from '$lib/makers';

	let login = '';
	let wish = '';

	// Every maker's page leads here with its own login filled in
	onMount(() => {
		login = new URLSearchParams(location.hash.slice(1)).get(OWNER_KEY) ?? '';
	});

	$: account = login.trim().replace(/^(https?:\/\/)?(github\.com\/)?@?/i, '').replace(/\/.*$/, '');
	$: line = ownershipLine(account || 'your-account');

	const field = 'mt-1 w-full rounded-lg border bg-background px-3 py-2';
</script>

<PageMeta
	title="Take ownership of your maker page | Observatory"
	description="If you make Obsidian plugins, your page on Observatory can be yours: correct it, add to it, or have it removed."
	path="/take-ownership"
/>

<div class="container max-w-3xl space-y-10 pb-12 pt-8">
	<div class="-mx-4">
		<PageHeader
			title="Take ownership of your page"
			description="If you make Obsidian plugins, you decide what your page on Observatory says about you. Write to us and we'll make the changes by hand. You don't need an account here."
		/>
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What you can do</h2>
		<ul class="list-disc space-y-1 pl-5">
			<li><strong>Correct it.</strong> Tell us what's wrong, missing or out of date.</li>
			<li>
				<strong>Add to it.</strong> Describe yourself and your plugins in your own words, or name projects and links you
				want people to see.
			</li>
			<li>
				<strong>Have it removed.</strong> We take the page down and don't make it again. Your plugins keep their own
				pages, which show what Obsidian's list says about them.
			</li>
		</ul>
		<p class="text-muted-foreground">Downloads, versions and stars come from Obsidian and GitHub, so those stay as reported.</p>
	</section>

	<section class="space-y-4">
		<h2 class="text-xl font-semibold">Show us it's you</h2>
		<label class="block">
			<span class="font-medium">Your GitHub account</span>
			<input class={field} bind:value={login} autocomplete="off" autocapitalize="off" spellcheck="false" />
		</label>
		<p>
			Put this line anywhere on your GitHub profile. You can take it off again once we've answered.
		</p>
		<p class="break-words rounded-lg bg-muted p-4 font-mono text-sm" data-testid="ownership-line">{line}</p>
	</section>

	<section class="space-y-4">
		<h2 class="text-xl font-semibold">Send us an email</h2>
		<label class="block">
			<span class="font-medium">What would you like to change?</span>
			<textarea class={field} rows="4" bind:value={wish} />
		</label>
		<a class="link-button link-button-main" href={ownershipEmail(account, wish)}>Write the email</a>
		<p class="text-sm text-muted-foreground">
			This opens your own email app with the message filled in, and nothing is sent until you send it there. If it
			doesn't open, write to
			<a class="text-link" href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>{#if account}{' '}and mention
				<a class="text-link" href={makerPath(account)}>your page</a>{/if}.
		</p>
	</section>
</div>
