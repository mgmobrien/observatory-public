<script lang="ts">
	import type { Column } from '../../types';
	import type { TableState } from '../../stores/tableStore';

	export let columns: Column[];
	export let tableState: TableState;
	export let isSorting: boolean;
	export let onSort: (column: Column) => void;
	export let activeSort: { key: string; direction: 'asc' | 'desc' } | undefined = undefined;

	// Use either the active sort from props or the table state
	$: currentSort = activeSort || tableState;
</script>

<thead>
	<tr class="border-b bg-muted/50 transition-colors hover:bg-muted">
		{#each columns as column}
			<th
				class="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 {column.class ?? ''}"
				style="width: {column.width}"
			>
				<button
					class="inline-flex items-center gap-2 transition-colors {column.sortable
						? 'cursor-pointer hover:text-foreground'
						: ''}
                        {currentSort.key === column.key
						? 'font-semibold text-foreground'
						: 'text-muted-foreground'}"
					class:cursor-pointer={column.sortable}
					class:opacity-50={isSorting}
					on:click={() => onSort(column)}
				>
					<span>{column.label}</span>
					{#if column.sortable}
						<span class="text-xs {currentSort.key === column.key ? 'opacity-100' : 'opacity-50'}">
							{#if currentSort.key === column.key}
								{#if isSorting}
									↻
								{:else}
									{currentSort.direction === 'asc' ? '↑' : '↓'}
								{/if}
							{:else}
								↕
							{/if}
						</span>
					{/if}
				</button>
			</th>
		{/each}
	</tr>
</thead>
