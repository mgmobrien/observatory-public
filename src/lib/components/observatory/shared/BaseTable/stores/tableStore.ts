import { writable } from 'svelte/store';
import type { Plugin } from '../types';

const NUMERIC_FIELDS = ['downloads', 'dailyDownloads', 'week', 'totalDownloads'];
const DATE_FIELDS = ['birthdate', 'lastUpdated'];

export interface TableState {
	key: string;
	direction: 'asc' | 'desc';
}

function compareValues(a: any, b: any, direction: 'asc' | 'desc', key: string): number {
	// Handle numeric fields
	if (NUMERIC_FIELDS.includes(key)) {
		// What wasn't counted is unknown, not zero, so it goes last either way
		const unknown = Number(a[key] == null) - Number(b[key] == null);
		if (unknown) return unknown;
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

export const sortPlugins = (plugins: Plugin[], { key, direction }: TableState): Plugin[] =>
	[...plugins].sort((a, b) => compareValues(a, b, direction, key));

/** Which column a table is sorted by, when the browser sorts it. It opens in the order that the lists arrive in. */
export function createTableStore() {
	const store = writable<TableState>({ key: 'week', direction: 'desc' });

	return {
		subscribe: store.subscribe,
		/** Names start at A, and numbers and dates with the highest */
		toggleSort: (key: string) =>
			store.update((state) => {
				if (state.key === key) return { key, direction: state.direction === 'desc' ? 'asc' : 'desc' };
				return { key, direction: [...NUMERIC_FIELDS, ...DATE_FIELDS].includes(key) ? 'desc' : 'asc' };
			})
	};
}
