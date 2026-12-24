<script lang="ts">
	import { Card } from '$lib/components/ui/card';
	import {
		AUTOMATIC_REVIEW_URL,
		REMOVAL_LIST_URL,
		describeDeparture,
		describeNote,
		type Departure
	} from '$lib/departed-plugins';

	export let departure: Departure & { listDate: string };
	export let name: string;
	export let repo: string | undefined = undefined;

	const link = 'text-link';

	$: note = !departure.reason && departure.note ? describeNote(departure.note) : undefined;
	$: text = describeDeparture(departure, departure.listDate);
</script>

<Card class="bg-accent/40">
	<section class="p-6" aria-labelledby="departure-heading" data-testid="departure">
		<h2 id="departure-heading" class="text-xl font-bold">
			{name} {text.status}
		</h2>
		<div class="mt-2 max-w-3xl space-y-2 text-sm leading-relaxed text-muted-foreground">
			<p>{text.when}</p>
			{#if departure.reason}
				<p data-testid="departure-reason">
					<a href={REMOVAL_LIST_URL} class={link}>Obsidian's removal list</a> gives this reason:
					<span class="font-medium text-foreground">“{departure.reason}”</span>
					{#if departure.issue}
						(<a href={departure.issue} rel="nofollow" class={link}>discussion on GitHub</a>)
					{/if}
				</p>
			{:else if note && departure.note}
				<p data-testid="departure-reason">
					{note.lead} <a href={departure.note.url} rel="nofollow" class={link}>{note.link}</a
					>{note.when}: <span class="font-medium text-foreground">{note.quotes}</span>
				</p>
				{#if note.after}<p>{note.after}</p>{/if}
			{:else}
				<p>
					{text.noReason}
					{#if text.mentionAutomaticReview}
						One possible reason is that since May 2026 Obsidian <a href={AUTOMATIC_REVIEW_URL} class={link}
							>reviews every release automatically</a
						> and takes a plugin out when a release doesn't pass.
					{/if}
				</p>
			{/if}
			{#if departure.successor}
				<p>
					The same repository is now listed as
					<a href="/plugins/{departure.successor.id}" class={link}>{departure.successor.name}</a>.
				</p>
			{/if}
			<p>
				{#if repo}
					<a href="https://github.com/{repo}" rel="nofollow" class={link}>Last known repository</a> ·
				{/if}
				<a href="/departed" class={link}>All departed plugins</a>
			</p>
		</div>
	</section>
</Card>
