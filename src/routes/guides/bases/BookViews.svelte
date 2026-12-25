<script lang="ts">
	// The same six notes in four of the layouts that Obsidian has. Drawn by us, not a screenshot.
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';

	const books = [
		{ name: 'Piranesi', author: 'Susanna Clarke', status: 'Finished', rating: 5, color: '#1d5d6b' },
		{ name: 'Kindred', author: 'Octavia E. Butler', status: 'Finished', rating: 5, color: '#8a3a2b' },
		{ name: 'Circe', author: 'Madeline Miller', status: 'Finished', rating: 4, color: '#8f5c1c' },
		{ name: 'The Overstory', author: 'Richard Powers', status: 'Reading', rating: null, color: '#35623a' },
		{ name: 'Stoner', author: 'John Williams', status: 'To read', rating: null, color: '#4a4e69' },
		{ name: 'Dune', author: 'Frank Herbert', status: 'To read', rating: null, color: '#94591a' }
	];
	const columns = ['To read', 'Reading', 'Finished'];
	const options = [
		{ value: 'cards' as const, label: 'Cards' },
		{ value: 'table' as const, label: 'Table' },
		{ value: 'board' as const, label: 'Board' },
		{ value: 'list' as const, label: 'List' }
	];
	let view: 'cards' | 'table' | 'board' | 'list' = 'cards';
</script>

<figure>
	<div class="pane p-4 sm:p-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="!m-0 font-medium">Six notes about books, as {view === 'list' ? 'a list' : view === 'cards' ? 'cards' : `a ${view}`}</p>
			<SegmentedControl label="Layout" {options} bind:value={view} />
		</div>
		<div class="mt-4 min-h-[17rem]">
			{#if view === 'cards'}
				<div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
					{#each books as { name, author, color } (name)}
						<div class="overflow-hidden rounded-lg border">
							<div class="flex h-36 items-end p-2.5 text-sm font-semibold leading-tight text-white sm:h-48" style="background:{color}">
								{name}
							</div>
							<div class="p-2.5 text-xs text-muted-foreground">{author}</div>
						</div>
					{/each}
				</div>
			{:else if view === 'table'}
				<div class="overflow-x-auto">
					<table class="w-full text-left text-sm">
						<thead><tr><th>Book</th><th>Author</th><th>Status</th><th>Rating</th></tr></thead>
						<tbody>
							{#each books as { name, author, status, rating } (name)}
								<tr><td class="font-medium">{name}</td><td>{author}</td><td>{status}</td><td>{rating ?? ''}</td></tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else if view === 'board'}
				<div class="grid grid-cols-3 gap-2 sm:gap-4">
					{#each columns as column (column)}
						<div class="rounded-lg bg-muted p-2 sm:p-3">
							<p class="!m-0 text-sm font-medium">{column}</p>
							{#each books.filter(({ status }) => status === column) as { name, author, color } (name)}
								<div class="mt-2 rounded-md border border-l-4 bg-card p-2 text-sm" style="border-left-color:{color}">
									<div class="font-medium leading-tight">{name}</div>
									<div class="mt-1 text-xs text-muted-foreground">{author}</div>
								</div>
							{/each}
						</div>
					{/each}
				</div>
			{:else}
				<ul class="!m-0">
					{#each books as { name, author } (name)}
						<li><strong>{name}</strong>, {author}</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
	<figcaption class="small">
		Each book is one ordinary note. Its author, status and rating are properties at the top of the note, and Bases
		shows the same notes in whichever layout you pick. We drew this ourselves.
	</figcaption>
</figure>

<style lang="postcss">
	th,
	td {
		padding: 9px 12px 9px 0;
		border-bottom: 1px solid hsl(var(--border));
	}
</style>
