/**
 * The address of the plugin list. With a search in it, everything comes after a #, as in
 * /plugins#search=kanban&page=2, because browsers don't send that part. Otherwise the host's
 * request log would hold what people type. Older links such as /plugins?search=kanban still work.
 */
export function listAddress(filters: Record<string, string | number | undefined>) {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
	return `/plugins${params.has('search') ? '#' : params.size ? '?' : ''}${params}`;
}

/** The filters after the #, or null when the server has already seen them all */
export function hiddenFilters(url: URL): URLSearchParams | null {
	const params = new URLSearchParams(url.hash.slice(1));
	return params.has('search') ? params : null;
}
