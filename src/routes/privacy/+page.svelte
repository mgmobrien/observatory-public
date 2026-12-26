<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { PageHeader } from '$lib/components/observatory/PageHeader';

	// Keep in step with tests/privacy.spec.ts, which fails when the site starts
	// using a cookie, browser storage or outside service this page doesn't cover.
</script>

<PageMeta
	title="Privacy | Observatory"
	description="What Observatory measures and what it doesn't: no cookies, no ads, no accounts, and visit counts that don't identify anyone."
	path="/privacy"
/>

<div class="container max-w-3xl space-y-10 pb-12 pt-8">
	<div class="-mx-4">
		<PageHeader
			title="Privacy"
			description="Observatory is made by System 3, the company behind Relay. You don't need an account to use it. We don't use cookies, show ads, or sell data about visitors."
		/>
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What we measure</h2>
		<p>
			We use <a class="underline" href="https://plausible.io/data-policy">Plausible</a> to count visits
			without cookies. It tells us which pages are read, roughly how long they stay open, where visitors
			come from, and what kinds of device they use. It doesn't tell us who anyone is.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What our host sees</h2>
		<p>
			Observatory runs on Vercel. Like any web host, it receives your IP address and browser details
			when you open a page, because it needs them to send the page back. We use its request logs to
			find errors and to count visits from search engines and AI assistants.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What you search for</h2>
		<p>
			When you search, we save the words, the date, and whether we found anything. We don't save
			your IP address with them, or anything that links one search to another.
		</p>
		<p>
			When you ask the Observatory agent, we send your question to an AI provider, which writes a
			short answer from our data. We send nothing else about you. We only use providers that agree
			not to keep what we send them. They may process it outside the EU. We save your question
			and the answer like any other search. With an answer, we also save which of its links are
			pressed and whether someone then asks again, sends feedback or closes it.
		</p>
		<p>
			Every week we check new searches with the help of an AI provider and delete any that seem to
			contain a name or something private. We keep the rest to learn what people need from
			Observatory. Searches are stored in the EU by Vercel, and we never publish them.
		</p>
	</section>

	<section id="messages" class="space-y-3">
		<h2 class="text-xl font-semibold">Messages you send us</h2>
		<p>
			People and AI agents can <a class="underline" href="/requests">send us feedback</a>. We save the
			message, the date, and whether a person or an agent sent it. We don't save your IP address or
			anything else about who sent it. Please leave out names and private details. An AI provider
			helps us read the messages. They are stored in the EU by Vercel and deleted after 90 days, and
			we never publish them. We may keep a note of an idea in our own words.
		</p>
	</section>

	<section id="saved-pages" class="space-y-3">
		<h2 class="text-xl font-semibold">Pages you save</h2>
		<p>
			You or your AI agent can <a class="underline" href="/customize">make a page</a> and save it with us.
			We save the page, when it was made and changed, whether you put it in the gallery, and whether someone
			reported it. We also save a code that lets us check your private link, but not the link itself. We
			don't save your IP address or anything else about you.
		</p>
		<p>
			Anyone who has the link can open the page and see its code, so please leave out private details. If
			you put it in the gallery, everyone can find it. We look at saved pages, with the help of an AI
			provider, to learn what people want from Observatory.
		</p>
		<p>
			Pages are stored in the EU by Vercel until you delete them with your private link. We may delete
			pages that harm others.
		</p>
		<p>
			We don't check the pages that others make. They run apart from the rest of the site, but a harmful
			one could pass on your IP address and what you type into it.
		</p>
	</section>

	<section id="what-you-use" class="space-y-3">
		<h2 class="text-xl font-semibold">What you say you use</h2>
		<p>
			You or your AI agent can tell us which plugins you use, what for, and why you stopped. You do this
			through GitHub, so your GitHub name and what you write are public, there and on our pages. We don’t
			save anything else about you. You can change or remove it at any time. GitHub keeps earlier versions,
			so <a class="underline" href="https://system3.md/contact">write to us</a> if you want those erased too.
			We mark lines from people who make a plugin, and we may remove spam, fakes and private details.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Videos</h2>
		<p>
			Some plugin pages offer a video from YouTube. Nothing is loaded from YouTube until you press
			play. Then YouTube receives your IP address, may show ads, and may save settings in your
			browser. We use the YouTube player that is
			meant to work without cookies. <a
				class="underline"
				href="https://policies.google.com/privacy">Google's privacy policy</a
			> covers what it does with this.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Charts on other sites</h2>
		<p>
			People can show our charts on their own sites. Such a chart loads from our host, which receives
			your IP address, your browser details and usually the name of that site, and it sets no cookies.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What stays in your browser</h2>
		<p>
			Your browser may remember settings you choose, such as a light or dark theme. We don't use
			them to track you.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">People on our loadout pages</h2>
		<p>
			<a class="underline" href="/loadouts">Loadout pages</a> describe the tools that people have
			said in public that they use. We write them only from what each person has published, and link
			to the source. People can also send a loadout themselves, and then the page shows what they sent.
			If a page is about you,
			<a class="underline" href="https://system3.md/contact">contact us</a> to correct it, take it over
			or have it removed.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">People who make plugins</h2>
		<p>
			<a class="underline" href="/makers">Maker pages</a> show what each maker's GitHub account shows in
			public: their plugins and projects, their public organizations, and which plugins they work on together. For some
			makers we also write a short profile, only from what they have published about themselves and their
			work, with links to the sources.
		</p>
		<p>
			If a page is about you, you can <a class="underline" href="/take-ownership">take ownership of it</a>. Send us
			an email, and we'll check that the GitHub account is yours and set it up with you. You can also ask us to
			correct the page or remove it. We use what you send us only for this.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Questions</h2>
		<p>
			The <a class="underline" href="https://system3.md/privacy">System 3 privacy policy</a> covers the
			company as a whole and says how to contact us.
		</p>
	</section>
</div>
