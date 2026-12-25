import { get, writable } from 'svelte/store';
import type { CategoryPlugin } from '../types';

async function fetchJson(path: string) {
	const response = await fetch(path);
	if (!response.ok) throw new Error(`Request failed: ${path} (${response.status})`);
	return response.json();
}

function createPluginStore() {
	const initialState = {
		categoryId: '',
		showingAll: false,
		isLoading: false,
		error: null as string | null,
		/** Ids of the plugins already on the page when it opens */
		topPluginIds: new Set<string>(),
		/** The rest of the category, fetched the first time it's asked for */
		remainingPlugins: null as CategoryPlugin[] | null
	};
	const store = writable(initialState);
	const { subscribe, set, update } = store;

	/** Fetches the rest of the category, unless it's here or on its way. */
	async function loadRemaining(then: { showingAll?: boolean } = {}) {
		const { categoryId, isLoading, remainingPlugins } = get(store);
		if (remainingPlugins || isLoading) return;

		update((state) => ({ ...state, isLoading: true, error: null }));
		try {
			const plugins: CategoryPlugin[] = await fetchJson(`/categories/${categoryId}/plugins.json`);
			update((state) =>
				state.categoryId === categoryId
					? {
							...state,
							...then,
							isLoading: false,
							remainingPlugins: plugins.filter((p) => !state.topPluginIds.has(p.id))
						}
					: state
			);
		} catch (err) {
			console.error('Error loading category plugins:', err);
			update((state) =>
				state.categoryId === categoryId
					? { ...state, isLoading: false, error: "Couldn't load the full list, so please try again." }
					: state
			);
		}
	}

	return {
		subscribe,
		initialize: (categoryId: string, topPlugins: CategoryPlugin[]) => {
			set({
				...initialState,
				categoryId,
				topPluginIds: new Set(topPlugins.map((p) => p.id))
			});
		},
		loadRemaining: () => loadRemaining(),
		toggleShowAll: async () => {
			const { showingAll, remainingPlugins } = get(store);
			if (showingAll || remainingPlugins) {
				update((state) => ({ ...state, showingAll: !showingAll, error: null }));
				return;
			}
			await loadRemaining({ showingAll: true });
		}
	};
}

export const pluginStore = createPluginStore();
