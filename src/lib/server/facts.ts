import type { AnswerFacts } from '$lib/answers/api';
import { guides } from '$lib/guides/guides';
import { people } from '$lib/loadouts/people';
import type { DirectoryPlugin } from '$lib/page-data';
import { findJobs } from './jobs';
import { searchPlugins } from './search';

const PLUGINS_PER_SEARCH = 8;
const MAX_PLUGINS = 24;

/** What the model may use to answer: only things we have a page for */
function describe(plugin: DirectoryPlugin) {
	const usedBy = people.flatMap(({ name, uses }) =>
		uses
			.filter((use) => use.plugin === plugin.id && !use.maker)
			.map(({ job, reason }) => ({ name, job, reason }))
	);
	return {
		id: plugin.id,
		name: plugin.name,
		does: plugin.description,
		category: plugin.categoryName,
		downloads: plugin.downloads,
		lastUpdate: plugin.lastUpdated && new Date(plugin.lastUpdated).toISOString().slice(0, 10),
		usedBy: usedBy.length ? usedBy.slice(0, 3) : undefined
	};
}

/** Everything we know that could help answer a question, found with a few searches */
export async function findFacts(
	fetch: typeof globalThis.fetch,
	searches: string[]
): Promise<AnswerFacts> {
	const found = await Promise.all(searches.map((query) => searchPlugins(fetch, query)));
	const plugins = new Map<string, DirectoryPlugin>();
	// The best of each search first, so that none of them crowds out the others
	for (let place = 0; place < PLUGINS_PER_SEARCH; place++) {
		for (const { plugins: matches } of found) {
			const plugin = matches[place];
			if (plugin && plugins.size < MAX_PLUGINS) plugins.set(plugin.id, plugin);
		}
	}
	const builtIn = new Set(
		searches
			.flatMap(findJobs)
			.filter((job) => job.builtIn)
			.map((job) => job.texts[0])
	);
	return {
		guides: guides.map(({ slug, title, answer }) => ({ id: `guide:${slug}`, title, answer })),
		people: people.map(({ id, name }) => ({ id, name })),
		builtIn: [...builtIn],
		plugins: [...plugins.values()].map(describe)
	};
}
