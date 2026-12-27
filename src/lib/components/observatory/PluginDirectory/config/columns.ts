import type { Column } from '../../shared/BaseTable/types';
import { categoryPath } from '$lib/directory-page';
import { categoryIcons } from '$lib/config/observatory/categoryIcons';
import { formatCompact, formatDate } from '$lib/downloads/axis';
import AboutCell from '../cells/AboutCell.svelte';
import WeekCell from '../cells/WeekCell.svelte';

export const defaultColumns: Column[] = [
	{
		key: 'name',
		label: 'Name',
		sortable: true,
		width: '38%',
		render: (plugin) => ({ component: AboutCell, props: { plugin } })
	},
	{
		key: 'week',
		label: 'This week',
		sortable: true,
		width: '20%',
		render: (plugin) => ({ component: WeekCell, props: { plugin } })
	},
	{
		key: 'downloads',
		label: 'All time',
		sortable: true,
		width: '10%',
		class: 'hidden md:table-cell',
		render: (plugin) => ({
			text: formatCompact(plugin.downloads ?? 0),
			wrapperClass: 'text-muted-foreground tabular-nums'
		})
	},
	{
		key: 'birthdate',
		label: 'First seen',
		sortable: true,
		width: '11%',
		class: 'hidden md:table-cell',
		render: (plugin) => ({
			text: plugin.birthdate
				? formatDate(plugin.birthdate, { month: 'short', year: 'numeric' })
				: 'Unknown',
			wrapperClass: 'text-muted-foreground'
		})
	},
	{
		key: 'category',
		label: 'Category',
		sortable: true,
		width: '21%',
		class: 'hidden md:table-cell',
		render: (plugin) => {
			const href = categoryPath(plugin);
			if (!href) return { text: '-', wrapperClass: 'text-muted-foreground' };
			const categoryId = plugin.category || '';
			const Icon = categoryIcons[categoryId];

			if (!Icon) {
				console.debug(`No icon found for category: ${categoryId}`);
			}

			return {
				component: Icon || null,
				props: {
					class: 'h-4 w-4 shrink-0',
					'aria-label': plugin.categoryName,
					title: plugin.categoryName
				},
				after: plugin.categoryName,
				wrapperClass: 'flex items-center gap-2 truncate text-muted-foreground',
				href,
				tooltipText: plugin.categoryName
			};
		}
	}
];
