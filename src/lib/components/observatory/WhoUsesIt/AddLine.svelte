<script lang="ts">
	import CopyMessage from '$lib/components/site/CopyMessage.svelte';
	import { formFor } from '$lib/visitor-lines';
	import { ASK_AGENT } from '$lib/visitor-loadouts';

	export let id: string;
	export let name: string;
</script>

<div class="mt-6" data-testid="add-line">
	<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
		<a class="link-button" href={formFor('use', id)} rel="nofollow">I use {name}</a>
		<a class="link-button" href={formFor('stopped', id)} rel="nofollow">I stopped using it</a>
	</div>
	<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
		This opens a short form on GitHub, where your name and what you write will be public. You can send the form
		again to change your line, or <a class="text-link" href={formFor('remove', id)} rel="nofollow"
			>take your line off</a
		>, and our <a class="text-link" href="/privacy#what-you-use">privacy page</a> says what we keep.
	</p>
	<details class="mt-3">
		<summary class="cursor-pointer py-2 font-medium">Have your agent add everything you use</summary>
		<div class="mt-1 max-w-3xl">
			<p>
				Give your AI agent this message. You get a page with all your plugins, and your reasons appear on each plugin’s
				page.
			</p>
			<CopyMessage message={ASK_AGENT} />
		</div>
	</details>
	<details>
		<summary class="cursor-pointer py-2 font-medium">How this works</summary>
		<div class="mt-1 max-w-3xl space-y-3 leading-relaxed">
			<p>
				<strong class="font-semibold">Do we check that people really use it?</strong> Mostly we can’t, so a line
				marked “Their word” is only what someone told us here, while the others link to what the person published.
			</p>
			<p>
				<strong class="font-semibold">Why are there no stars?</strong> An average of two or three ratings tells
				you very little. What someone used a plugin for, and why they stopped, helps you see whether your case
				is the same.
			</p>
			<p>
				<strong class="font-semibold">Can makers add their own plugin?</strong> Yes, but their lines are marked, come last
				and aren’t counted, and the same goes for people who make another plugin for the same job. No line changes a plugin’s
				place in our lists.
			</p>
			<p>
				<strong class="font-semibold">What do we remove?</strong> We remove spam, attacks on people, private details and
				fakes. We never remove a line for being negative, and that includes lines about Relay, which we make.
			</p>
		</div>
	</details>
</div>
