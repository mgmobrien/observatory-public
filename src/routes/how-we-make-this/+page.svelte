<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { PageHeader } from '$lib/components/observatory/PageHeader';

	// Changes to this wording need approval first. Everything it says about how the
	// guides are made and checked has to stay true.
</script>

<PageMeta
	title="How we make this | Observatory"
	description="How Observatory is researched, written and checked, who runs it, and how to report a mistake."
	path="/how-we-make-this"
/>

<div class="container max-w-3xl space-y-10 pb-12 pt-8">
	<div class="-mx-4">
		<PageHeader
			title="How we make this"
			description="AI agents do most of the research, writing and coding for Observatory. A person at System 3 decides what the site covers and sets the rules the agents work to, but does not check every page."
		/>
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">How the guides are written</h2>
		<p>
			An agent reads public sources, such as documentation, release histories and what people have
			written about using each tool. It compares the options and links its sources next to the
			claims they support.
		</p>
		<p>
			We don't test most of the plugins ourselves. Where we tried one, the guide says so. When we could find only a few people who had used something, the guide says that too.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">How we decide what to suggest</h2>
		<p>
			We suggest one option over another only when at least two separate kinds of evidence point the
			same way, such as a tool's documentation and the experience of people who use it. Each
			suggestion says how confident we are, and a guide that finds no good answer says so.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">How the guides are checked</h2>
		<p>
			Before a guide goes live, a second agent that did not write it compares its claims with the
			sources. That catches many mistakes but not all of them, so follow the links before you rely
			on something important. The date at the top of each guide is the last time it was checked.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Where the numbers come from</h2>
		<p>
			We record the download counts that Obsidian publishes for every plugin, once a day. They
			include updates and automated requests, so they are not a number of people. You can <a
				class="text-link"
				href="/data">read about the data and use it yourself</a
			>.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Who runs this site</h2>
		<p>
			Observatory is made by <a class="text-link" href="https://system3.md">System 3</a>, which also
			makes <a class="text-link" href="/plugins/system3-relay">Relay</a>, a plugin for working
			together in Obsidian. Relay is listed and judged by the same rules as every other plugin, and
			any guide that includes it says that we make it. The star chart of
			<a class="text-link" href="/plugins">all plugins</a> always shows Relay's name, however many downloads it
			has.
		</p>
		<p>
			If a plugin copies another plugin's code without credit, we leave it out of our lists, charts
			and guides, and its page says so and links to the evidence. That holds for any plugin that is
			copied, not only for Relay.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">If you find a mistake</h2>
		<p>
			<a class="text-link" href="/requests">Tell us what is wrong</a>. You don't need an account,
			and we don't ask who you are. If you would like a reply,
			<a class="text-link" href="https://system3.md/contact">contact System 3</a> instead.
		</p>
	</section>
</div>
