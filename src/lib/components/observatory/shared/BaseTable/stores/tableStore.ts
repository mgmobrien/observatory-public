import { writable, get } from 'svelte/store';
import type { Plugin } from '../types';

const NUMERIC_FIELDS = ['downloads', 'dailyDownloads', 'week', 'totalDownloads'];
const DATE_FIELDS = ['birthdate', 'lastUpdated'];

export interface TableState {
	sortKey: string | null;
	sortDirection: 'asc' | 'desc';
}

export function createTableStore() {
	const store = writable<TableState>({
		sortKey: 'downloads',
		sortDirection: 'desc'
	});

	function compareValues(a: any, b: any, direction: 'asc' | 'desc', key: string): number {
		// Handle null/undefined values
		if (a === null || a === undefined) return direction === 'asc' ? -1 : 1;
		if (b === null || b === undefined) return direction === 'asc' ? 1 : -1;

		// Handle numeric fields
		if (NUMERIC_FIELDS.includes(key)) {
			const numA = Number(a[key]) || 0;
			const numB = Number(b[key]) || 0;
			return direction === 'asc' ? numA - numB : numB - numA;
		}

		// Handle date fields
		if (DATE_FIELDS.includes(key)) {
			const dateA = a[key] ? new Date(a[key]).getTime() : 0;
			const dateB = b[key] ? new Date(b[key]).getTime() : 0;
			return direction === 'asc' ? dateA - dateB : dateB - dateA;
		}

		// Handle strings
		const aStr = String(a[key] || '').toLowerCase();
		const bStr = String(b[key] || '').toLowerCase();
		return direction === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
	}

	return {
		subscribe: store.subscribe,
		toggleSort: (key: string) => {
			store.update((state) => {
				if (state.sortKey === key) {
					return {
						...state,
						sortDirection: state.sortDirection === 'asc' ? 'desc' : 'asc'
					};
				}
				return {
					sortKey: key,
					sortDirection: 'desc'
				};
			});
		},
		sort: (plugins: Plugin[]) => {
			const state = get(store);
			if (!state.sortKey) return plugins;

			return [...plugins].sort((a, b) => compareValues(a, b, state.sortDirection, state.sortKey!));
		}
	};
}
