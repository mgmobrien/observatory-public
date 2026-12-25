<script lang="ts">
	import type { Said } from '$lib/who-uses-it';
	import { formFor } from '$lib/visitor-lines';

	export let lines: Said[];
	export let plugin: { id: string; name: string };
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: the words come from strangers' text. -->
<ul class="mt-2 space-y-3 break-words leading-relaxed">
	{#each lines as { person, visitor, text, sources }}
		<li>
			{#if person && visitor}
				<a href={person.href} rel="nofollow ugc" class="text-link font-medium">{person.name}</a>
				{#if visitor.maker || visitor.rival}
					<span class="rounded border px-1.5 py-0.5 text-xs text-muted-foreground"
						>{visitor.maker ? `Helps make ${plugin.name}` : `Makes ${visitor.rival}`}</span
					>
				{/if}
				<span dir="auto">“{text}”</span>
				{visitor.more}
			{:else}
				{#if person}<a href={person.href} class="text-link font-medium">{person.name}</a>{/if}
				{text}
			{/if}
			<span class="text-sm text-muted-foreground"
				>{#each sources as { text, href }, i}{i ? ' · ' : ''}<a
						{href}
						rel="nofollow ugc"
						class="text-link whitespace-nowrap">{text}</a
					>{/each}{#if visitor}{' · '}<a
						href={formFor('report', `${plugin.id}, ${person?.name}`)}
						rel="nofollow"
						class="text-link"
						aria-label="Report this line by {person?.name}">Report this line</a
					>{/if}</span
			>
		</li>
	{/each}
</ul>
