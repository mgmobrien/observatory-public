<script lang="ts">
	// Every category by how its part of all plugin downloads changed in twelve months. The line in each
	// row runs from the part a year ago to the part now. Used by the short guide on what grows fastest.
	import { longDate } from '$lib/downloads/axis';
	import { tipFor } from '$lib/downloads/pointing';
	import { partText, timesText, type CategoryRow } from './live';

	export let end: string;
	export let rows: CategoryRow[];
	/** An agent's paragraph with [[category-id]] for names, while it still holds */
	export let note: string | null;

	$: most = 1.06 * Math.max(...rows.flatMap(({ from, to }) => [from, to]));
	const at = (share: number, most: number) => (100 * share) / most;
	$: names = new Map(rows.map(({ id, name }) => [id, name]));
	$: parts = (note ?? '').split(/\[\[([^\]]+)\]\]/);
</script>

{#if note}
	<p data-testid="live-note">
		{#each parts as part, i}{#if i % 2}<a href="/categories/{part}">{names.get(part)}</a>{:else}{part}{/if}{/each}
	</p>
{/if}

<h2>All {rows.length} categories, by what they gained</h2>
<p class="small key">
	<span><i class="dot before"></i> Part of all downloads a year ago</span>
	<span><i class="dot up"></i> Now, after a gain</span>
	<span><i class="dot down"></i> Now, after a loss</span>
	<span>Through {longDate(end)}</span>
</p>
<table data-testid="live-categories">
	<thead>
		<tr>
			<th scope="col">Category</th>
			<th scope="col" class="track-cell"><span class="sr-only">Change in its part of all downloads</span></th>
			<th scope="col" class="number">Year ago</th>
			<th scope="col" class="number">Now</th>
			<th scope="col" class="number">Growth</th>
		</tr>
	</thead>
	<tbody>
		{#each rows as { id, name, from, to, times } (id)}
			<tr>
				<th scope="row"><a href="/categories/{id}">{name}</a></th>
				<td class="track-cell">
					<div
						class="track"
						aria-hidden="true"
						use:tipFor={{
							value: `${partText(from)} to ${partText(to)}`,
							note: `${name}, with ${timesText(times)} the downloads of the year before`,
							share: at(to, most) / 100
						}}
					>
						<span
							class="line {to >= from ? 'up' : 'down'}"
							style="left:{at(Math.min(from, to), most)}%;width:{at(Math.abs(to - from), most)}%"
						></span>
						<span class="dot before" style="left:{at(from, most)}%"></span>
						<span class="dot {to >= from ? 'up' : 'down'}" style="left:{at(to, most)}%"></span>
					</div>
				</td>
				<td class="number">{partText(from)}</td>
				<td class="number now">{partText(to)}</td>
				<td class="number">{timesText(times)}</td>
			</tr>
		{/each}
	</tbody>
</table>
<p class="small">“Growth” compares downloads in the last twelve months with the twelve before, so 2× is twice as many.</p>

<style lang="postcss">
	table {
		width: 100%;
		max-width: 900px;
		margin: 14px 0;
		border-collapse: collapse;
		font-size: 15px;
	}
	th,
	td {
		padding: 7px 0;
		text-align: left;
		vertical-align: middle;
	}
	thead th {
		font-size: 13px;
		font-weight: 500;
		color: hsl(var(--muted-foreground));
	}
	tbody tr {
		border-top: 1px solid hsl(var(--border));
	}
	tbody th {
		padding-right: 14px;
		font-weight: 500;
		line-height: 1.3;
	}
	.number {
		width: 76px;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.now {
		font-weight: 600;
	}
	.track-cell {
		width: 42%;
	}
	.track {
		position: relative;
		height: 22px;
	}
	.line {
		position: absolute;
		top: 9px;
		height: 4px;
	}
	.dot {
		position: absolute;
		top: 5px;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
	}
	.before {
		@apply bg-zinc-400 dark:bg-zinc-500;
	}
	.up {
		@apply bg-emerald-700 dark:bg-emerald-400;
	}
	.down {
		@apply bg-orange-600 dark:bg-orange-400;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		max-width: none;
	}
	.key span {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.key .dot {
		position: static;
		margin: 0;
	}
	@media (max-width: 640px) {
		.track-cell {
			width: 22%;
		}
		thead .track-cell {
			width: 22%;
		}
		.number {
			width: 52px;
			font-size: 13px;
		}
		tbody th {
			padding-right: 8px;
			font-size: 14px;
		}
		thead th {
			font-size: 11px;
		}
	}
</style>
