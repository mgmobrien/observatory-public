<script lang="ts">
	/** Releases per month as bars that show their month and count when pointed at. */
	import { formatDate } from '$lib/downloads/axis';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { columns } from '$lib/downloads/pointing';

	/** `empty` replaces the total under the name */
	export let rows: { name: string; id: string; months: number[]; empty?: string }[];
	/** The year whose January comes first */
	export let start: number;

	$: top = Math.max(1, ...rows.flatMap(({ months }) => months));
	$: count = rows[0].months.length;

	const label = (index: number) =>
		formatDate(
			`${start + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}-01`,
			{ month: 'long', year: 'numeric' }
		);
	const releases = (n: number) => `${n || 'No'} release${n === 1 ? '' : 's'}`;
	const sum = (months: number[]) => months.reduce((a, b) => a + b, 0);
</script>

<div class="chart">
	{#each rows as { name, id, months, empty }}
		<div class="chart-row">
			<div class="chart-name">
				<a href="/plugins/{id}">{name}</a>
				<span>{empty ?? releases(sum(months))}</span>
			</div>
			<PointChart
				at={columns(count)}
				describe={(index) => ({ value: releases(months[index]), note: `${name}, ${label(index)}` })}
				label="Releases of {name} in each month from {label(0)} to {label(count - 1)}: {empty ??
					sum(months)}"
				class="bars"
				let:index
			>
				<div class="columns">
					{#each months as n, month}
						<i class:on={index === month}><span style="height: {(n / top) * 100}%"></span></i>
					{/each}
				</div>
			</PointChart>
		</div>
	{/each}
	<div class="ends"><span>{label(0)}</span><span>{label(count - 1)}</span></div>
</div>

<style lang="postcss">
	.chart {
		margin-top: 18px;
	}
	.chart-row {
		display: grid;
		grid-template-columns: 180px minmax(0, 1fr);
		align-items: end;
		gap: 14px;
		padding-top: 12px;
		border-bottom: 1px solid hsl(var(--border));
	}
	.chart-name {
		padding-bottom: 6px;
		font-size: 15px;
		line-height: 1.3;
	}
	.chart-name a {
		font-weight: 600;
	}
	.chart-name span {
		display: block;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.columns {
		display: flex;
		height: 64px;
	}
	.columns i {
		display: flex;
		flex: 1;
		align-items: flex-end;
		padding: 0 1.5px;
	}
	.columns span {
		display: block;
		width: 100%;
		border-radius: 2px 2px 0 0;
		@apply bg-emerald-700 dark:bg-emerald-400;
	}
	.columns i.on {
		background: hsl(var(--muted));
	}
	.columns i.on span {
		background: #c2540f;
	}
	.ends {
		display: flex;
		justify-content: space-between;
		margin-left: 194px;
		padding-top: 6px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	@media (max-width: 600px) {
		.chart-row {
			grid-template-columns: 104px minmax(0, 1fr);
		}
		.chart-name {
			font-size: 13px;
		}
		/* Six years of months are about 3px each on a phone */
		.columns i {
			padding: 0 0.4px;
		}
		.columns span {
			border-radius: 0;
		}
		.ends {
			margin-left: 118px;
		}
	}
</style>
