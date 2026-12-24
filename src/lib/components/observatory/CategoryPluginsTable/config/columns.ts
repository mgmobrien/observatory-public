import type { Column } from '../../shared/BaseTable/types';
import PluginNameCell from '../../shared/BaseTable/components/TableCell/PluginNameCell.svelte';

export const categoryColumns: Column[] = [
	{
		key: 'name',
		label: 'Name',
		sortable: true,
		width: '41%',
		render: (plugin, helpers) => {
			if (!helpers) return plugin.name;

			return {
				component: PluginNameCell,
				props: {
					plugin,
					href: `/plugins/${plugin.id}`,
					colorClass: helpers.getPluginColor(plugin),
					isVisible: helpers.visibleIds.has(plugin.id),
					onToggle: () => helpers.onToggleVisibility(plugin.id)
				}
			};
		}
	},
	{
		key: 'totalDownloads',
		label: 'Total downloads',
		sortable: true,
		width: '18%',
		class: 'hidden md:table-cell',
		render: (plugin) => ({
			text: plugin.totalDownloads?.toLocaleString('en-US') ?? '0',
			wrapperClass: 'text-muted-foreground'
		})
	},
	{
		key: 'week',
		label: 'Last 7 days',
		sortable: true,
		width: '18%',
		render: (plugin) => ({
			text: plugin.week?.toLocaleString('en-US') ?? 'Not counted',
			wrapperClass: 'text-muted-foreground'
		})
	},
	{
		key: 'birthdate',
		label: 'First counted',
		sortable: true,
		width: '23%',
		class: 'hidden md:table-cell',
		render: (plugin) => ({
			text: plugin.birthdate || '-',
			wrapperClass: 'text-muted-foreground'
		})
	}
];
