<script lang="ts" context="module">
	/** A cell can open with a link, such as a maker's name that leads to their page */
	export type Cell = string | { link: string; href: string; after?: string };
</script>

<script lang="ts">
	/** The things compared, in column order. */
	export let options: string[];
	/** Each row is what is being compared, then one cell per option. */
	export let rows: Cell[][];
</script>

<table class="compare">
	<thead>
		<tr>
			<td></td>
			{#each options as option}<th scope="col">{option}</th>{/each}
		</tr>
	</thead>
	<tbody>
		{#each rows as [label, ...cells]}
			<tr>
				<th scope="row">{typeof label === 'string' ? label : label.link}</th>
				{#each cells as cell, i}
					<td><span class="option">{options[i]}: </span>{#if typeof cell === 'string'}{cell}{:else}<a href={cell.href}>{cell.link}</a>{cell.after ?? ''}{/if}</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>

<style>
	.compare {
		width: 100%;
		margin-top: 0.5rem;
		border-collapse: collapse;
		table-layout: fixed;
		font-size: 15px;
	}
	.compare th,
	.compare td {
		padding: 11px 16px 11px 0;
		border-bottom: 1px solid hsl(var(--border));
		text-align: left;
		vertical-align: top;
	}
	.compare thead th {
		font-weight: 600;
	}
	.compare tbody th {
		font-weight: 500;
	}
	.option {
		display: none;
		font-weight: 600;
	}
	@media (max-width: 760px) {
		.compare thead {
			display: none;
		}
		.compare tr {
			display: block;
			padding: 12px 0;
			border-bottom: 1px solid hsl(var(--border));
		}
		.compare th,
		.compare td {
			display: block;
			padding: 2px 0;
			border: 0;
		}
		.compare tbody th {
			font-weight: 600;
		}
		.option {
			display: inline;
		}
	}
</style>
