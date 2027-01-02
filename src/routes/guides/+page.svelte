<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { guides, TOPICS } from '$lib/guides/guides';

	const groups = TOPICS.map((topic) => ({
		topic,
		guides: guides.filter((guide) => guide.topic === topic && !guide.short)
	}));
	const short = guides.filter((guide) => guide.short);
</script>

<PageMeta
	title="Guides to choosing Obsidian plugins | Observatory"
	description="Guides that compare the real options for one job in Obsidian, say what we would start with and how sure we are, and link to every source."
	path="/guides"
/>

<div class="container pb-12 pt-8">
	<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Guides</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		What we would start with for each job in Obsidian, and how sure we are. This is
		<a class="text-link" href="/how-we-make-this">how we make them</a>.
	</p>

	{#each groups as { topic, guides }}
		<section class="mt-12 grid gap-x-10 gap-y-2 border-t border-foreground/25 pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
			<h2 class="text-xl font-semibold tracking-tight">{topic}</h2>
			<ul class="grid gap-x-12 md:grid-cols-2">
				{#each guides as guide}
					<li class="link-card border-t-0 py-3 lg:pt-0.5">
						<a class="cover-link text-link text-lg font-semibold leading-snug" href="/guides/{guide.slug}">{guide.title}</a>
						<p class="mt-1 text-sm">{guide.answer}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/each}

	<section id="short" class="mt-12 grid gap-x-10 gap-y-2 border-t border-foreground/25 pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
		<h2 class="text-xl font-semibold tracking-tight">Short answers</h2>
		<ul class="grid gap-x-12 md:grid-cols-2">
			{#each short as guide}
				<li class="link-card border-t-0 py-3 lg:pt-0.5">
					<a class="cover-link text-link text-lg font-semibold leading-snug" href="/guides/{guide.slug}">{guide.title}</a>
					<p class="mt-1 text-sm">{guide.answer}</p>
				</li>
			{/each}
		</ul>
	</section>
</div>
