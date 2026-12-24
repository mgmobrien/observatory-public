import type { Plugin, SortDirection } from '../types';

export function sortPlugins(plugins: Plugin[], field: string, direction: SortDirection): Plugin[] {
    return [...plugins].sort((a, b) => {
        const modifier = direction === 'asc' ? 1 : -1;
        
        if (field === 'downloads' || field === 'dailyDownloads' || field === 'week' || field === 'totalDownloads') {
            return ((a[field] || 0) - (b[field] || 0)) * modifier;
        }
        
        return (a[field] ?? '').toString().localeCompare((b[field] ?? '').toString()) * modifier;
    });
}
