import { writable } from 'svelte/store';
import { MAX_QUERY_LENGTH, SEARCH_PATH, type SearchResponse } from './api';

interface SearchState {
	/** The search that `results` or `failed` belongs to */
	query: string;
	results: SearchResponse | null;
	isLoading: boolean;
	failed: boolean;
}

const TYPING_PAUSE_MS = 150;

export function createSearchStore() {
	const empty: SearchState = { query: '', results: null, isLoading: false, failed: false };
	const { subscribe, set, update } = writable<SearchState>(empty);
	let timer: ReturnType<typeof setTimeout>;
	let request: AbortController | undefined;

	function stop() {
		clearTimeout(timer);
		request?.abort();
	}

	async function run(query: string) {
		const { signal } = (request = new AbortController());
		try {
			const response = await fetch(SEARCH_PATH, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ query: query.slice(0, MAX_QUERY_LENGTH) }),
				signal
			});
			if (!response.ok) throw new Error(`Search failed: ${response.status}`);
			const results: SearchResponse = await response.json();
			if (!signal.aborted) set({ query, results, isLoading: false, failed: false });
		} catch {
			// A search that was replaced by a newer one is not a failure
			if (!signal.aborted) set({ query, results: null, isLoading: false, failed: true });
		}
	}

	return {
		subscribe,
		search(query: string) {
			stop();
			// The last results stay in place until the new ones arrive
			update((state) => ({ ...state, isLoading: true }));
			timer = setTimeout(() => run(query), TYPING_PAUSE_MS);
		},
		clear() {
			stop();
			set(empty);
		}
	};
}

export const searchStore = createSearchStore();
