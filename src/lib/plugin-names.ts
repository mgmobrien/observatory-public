/**
 * Lets /plugins/{name} lead to a plugin whose id differs from its name, as /plugins/kanban does
 * to obsidian-kanban. One rule covers every plugin, and it only applies to an address that would
 * otherwise be a 404, so a plugin's id always wins.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { normalize } from './search/words';

/** The name as it would be typed in an address: "Advanced Tables" is "advanced-tables" */
export function nameSlug(name: string): string {
	// "Tracker+" and "Tracker" are different plugins
	return normalize(name.replace(/\+/g, ' plus ')).replace(/ /g, '-');
}

/**
 * The plugin each name leads to. A listed plugin comes before departed ones. A name shared by
 * several plugins leads nowhere, because picking one would be a guess.
 */
export function buildPluginNames(
	listed: Array<{ id: string; name: string }>,
	departed: Array<{ id: string; name: string }>
): Record<string, string> {
	const names = new Map<string, string>();
	for (const plugins of [departed, listed]) {
		const bySlug = new Map<string, string[]>();
		for (const { id, name } of plugins) {
			const slug = nameSlug(name);
			if (slug) bySlug.set(slug, [...(bySlug.get(slug) ?? []), id]);
		}
		for (const [slug, ids] of bySlug) {
			if (ids.length === 1) names.set(slug, ids[0]);
			else names.delete(slug);
		}
	}
	// An id written with capitals or spaces, such as "Dataview", finds its own page
	for (const { id } of [...departed, ...listed]) names.set(nameSlug(id), id);
	return Object.fromEntries([...names].sort(([a], [b]) => (a < b ? -1 : 1)));
}
