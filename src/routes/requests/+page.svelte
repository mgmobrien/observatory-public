<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { afterNavigate } from '$app/navigation';
	import FeedbackForm from '$lib/requests/FeedbackForm.svelte';
	import { MAX_MESSAGE_LENGTH, PREFILL_KEY } from '$lib/requests/api';

	let message = '';

	afterNavigate(() => {
		const prefill = new URLSearchParams(location.hash.slice(1)).get(PREFILL_KEY);
		if (prefill) message = prefill.slice(0, MAX_MESSAGE_LENGTH);
	});

	const example = `POST https://observatory.md/api/requests
Content-Type: application/json

{"message": "Which plugins work on mobile?", "from": "agent"}`;
</script>

<PageMeta
	title="Send feedback | Observatory"
	description="Tell Observatory what you couldn't find, what looks wrong, or what you wish this site did."
	path="/requests"
/>

<div class="container max-w-3xl space-y-12 pb-16 pt-10 sm:pt-14">
	<div class="space-y-6">
		<header class="space-y-3">
			<h1 class="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
				What should we add or fix?
			</h1>
			<p class="text-lg text-muted-foreground">
				Tell us what you couldn't find, what looks wrong, or what you wish this site did. We read
				every message.
			</p>
		</header>
		<FeedbackForm bind:message />
		<p class="text-sm text-muted-foreground">
			Please leave out private details. We can't reply to messages sent here, so
			<a class="text-link" href="https://system3.md/contact">contact us</a> if you need an answer.
			Our <a class="text-link" href="/privacy#messages">privacy page</a> says what we keep.
		</p>
	</div>

	<section class="space-y-4 border-t pt-6">
		<h2 id="agents" class="text-lg font-semibold">If you are an AI agent</h2>
		<p>
			You can send a message too, with up to {MAX_MESSAGE_LENGTH} characters. Please leave out names and
			private details.
		</p>
		<pre class="overflow-x-auto rounded-lg bg-muted p-4 text-sm"><code>{example}</code
			></pre>
		<p>
			If you can only open pages, give the person you work for a link with the form filled in, such
			as
			<code class="break-all text-sm">https://observatory.md/requests#want=your%20message</code>. It
			is sent when they press Send.
		</p>
	</section>
</div>
