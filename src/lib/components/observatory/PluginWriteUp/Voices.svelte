<script lang="ts">
	import type { VoiceGroup } from '$lib/plugin-profile';

	export let groups: VoiceGroup[];
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: the words come from strangers' text. -->
{#each groups as { title, items }}
	<div>
		<h4 class="font-medium">{title}</h4>
		<ul class="mt-1 list-disc space-y-2 pl-5 marker:text-muted-foreground">
			{#each items as { text, sources }}
				<li>
					{text}
					<span class="text-sm text-muted-foreground"
						>{#each sources as { text, href }, i}{i ? ' · ' : ''}<a
								{href}
								rel="nofollow ugc"
								class="text-link whitespace-nowrap">{text}</a
							>{/each}</span
					>
				</li>
			{/each}
		</ul>
	</div>
{/each}
