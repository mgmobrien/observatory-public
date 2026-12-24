import type { Plugin } from '../types';

export function normalizeStr(str: string | null | undefined): string {
    return (str || '').toLowerCase().trim();
}

export function pluginMatchesSearch(plugin: Plugin, term: string): boolean {
    if (!term) return true;

    const searchTerm = normalizeStr(term);

    return (
        normalizeStr(plugin.name).includes(searchTerm) ||
        normalizeStr(plugin.author).includes(searchTerm) ||
        normalizeStr(plugin.description).includes(searchTerm) ||
        normalizeStr(plugin.category).includes(searchTerm) ||
        normalizeStr(plugin.categoryName).includes(searchTerm) ||
        (plugin.tags || []).some((tag) => normalizeStr(tag).includes(searchTerm))
    );
}

export const memoizedSearch = (() => {
    const cache = new Map();
    const MAX_CACHE_SIZE = 100;

    return (plugins: Plugin[], term: string) => {
        const cacheKey = term;
        if (cache.has(cacheKey)) {
            return cache.get(cacheKey);
        }

        const result = plugins.filter(plugin => pluginMatchesSearch(plugin, term));

        if (cache.size >= MAX_CACHE_SIZE) {
            const firstKey = cache.keys().next().value;
            cache.delete(firstKey);
        }
        cache.set(cacheKey, result);

        return result;
    };
})();
