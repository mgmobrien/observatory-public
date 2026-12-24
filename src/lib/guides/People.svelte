<script lang="ts" context="module">
	/** Someone who has written about how they do this job, and the plugins they name. */
	export type Person = {
		who: string;
		url: string;
		when: string;
		what: string;
		/** Name and plugin id */
		plugins: [string, string][];
		note?: string;
	};
	export type PeopleGroup = { way: string; list: Person[] };
</script>

<script lang="ts">
	/** The people read for a guide, grouped by the way they do the job. */
	export let people: PeopleGroup[];
</script>

<table class="people">
	<thead>
		<tr><th scope="col">Who</th><th scope="col">What they do</th><th scope="col">Plugins</th></tr>
	</thead>
	{#each people as { way, list }}
		<tbody>
			<tr class="way"><th colspan="3" scope="rowgroup">{way}</th></tr>
			{#each list as person}
				<tr>
					<th scope="row"><a href={person.url}>{person.who}</a> <span class="year">{person.when}</span></th>
					<td>{person.what}</td>
					<td>
						{#each person.plugins as [name, id], i}{i ? ', ' : ''}<a href="/plugins/{id}">{name}</a
							>{/each}
						{#if person.note}{person.note}{:else if !person.plugins.length}No plugins{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	{/each}
</table>

<style lang="postcss">
	.people {
		width: 100%;
		margin-top: 20px;
		border-collapse: collapse;
		font-size: 15px;
	}
	.people th,
	.people td {
		padding: 9px 16px 9px 0;
		border-bottom: 1px solid hsl(var(--border));
		text-align: left;
		vertical-align: top;
		font-weight: 400;
	}
	.people thead th,
	.people .way th {
		font-weight: 600;
	}
	.people .way th {
		padding-top: 22px;
		@apply text-emerald-800 dark:text-emerald-300;
	}
	.people tbody th {
		width: 25%;
	}
	.people td:last-child {
		width: 27%;
	}
	.year {
		font-size: 13px;
		color: hsl(var(--muted-foreground));
	}
	@media (max-width: 600px) {
		.people thead {
			display: none;
		}
		.people tr:not(.way) {
			display: block;
			padding: 10px 0;
			border-bottom: 1px solid hsl(var(--border));
		}
		.people tr:not(.way) th,
		.people td,
		.people td:last-child {
			display: block;
			width: auto;
			padding: 1px 0;
			border: 0;
		}
	}
</style>
