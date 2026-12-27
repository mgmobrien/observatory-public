import type { AnswerFacts, AnswerNumbers, AnswerTopic } from '$lib/answers/api';
import { guides } from '$lib/guides/guides';
import { people } from '$lib/loadouts/people';
import type { DirectoryPlugin } from '$lib/page-data';
import { hasEveryWord, normalize, searchWords } from '$lib/search/words';
import { findJobs } from './jobs';
import { readPlugin } from './numbers';
import { USES, vaultPath } from '$lib/shared-vaults';
import { loadDeparted, loadDirectory, loadLoadouts, loadNumbers, loadVaults } from './page-data';
import { loadoutPath } from '$lib/visitor-loadouts';
import { searchPlugins } from './search';

const PLUGINS_PER_SEARCH = 8;
const MAX_PLUGINS = 24;
/** Kinds of plugins, such as Kanban boards, whose numbers go with one question */
const MAX_KINDS = 3;
const MAX_NAMED = 3;

/** Every page with numbers or lists of our own, so that an answer can always point to the right one */
const pages = [
	[
		'/categories/chart/growth',
		'How the categories grew',
		'Which kinds of plugins gain or lose ground, since 2020'
	],
	['/categories', 'All categories', 'Kinds of plugins, with downloads and growth'],
	[
		'/leaders',
		'The most downloaded plugins',
		'Leaders by week, month, three months, year and all time'
	],
	['/plugins', 'All plugins', 'The whole list, to search, filter and sort'],
	['/this-week', 'This week', 'What rose, fell, arrived and was updated'],
	['/new', "This week's new plugins", 'Every plugin that was just added'],
	['/updates', "This week's new versions", 'Plugins that were just updated'],
	['/departed', 'Departed plugins', "Plugins that left Obsidian's list, and why"],
	['/makers', 'Plugin makers', 'Who makes plugins, and how often they are downloaded'],
	['/unlisted', 'Plugins outside the store', "Plugins that are only on GitHub, which Obsidian hasn't reviewed"],
	['/themes', 'Obsidian themes', 'Every theme by downloads and color'],
	['/awards', 'Awards', 'The most downloaded plugin of the month for each job'],
	['/loadouts', 'Loadouts', 'Vaults that people share for others to open, and what known people use and why'],
	[
		'/boom',
		'The boom in Obsidian plugins',
		'New plugins by month, AI in their code, and other tools'
	],
	['/guides', 'All guides', 'Guides that compare plugins for a job'],
	['/following', 'Follow plugins', 'A page of your own with news about the plugins you pick'],
	['/customize', 'Your own page', 'How an AI agent builds you a page with our data'],
	['/data', 'Our data', 'Files with all numbers, free to use, and what each one means']
].map(([path, name, shows]) => ({ id: `page:${path}`, name, shows }));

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
		category: plugin.categoryName || undefined,
		downloads: plugin.downloads,
		week: plugin.week ?? undefined,
		lastUpdate: plugin.lastUpdated
			? new Date(plugin.lastUpdated).toISOString().slice(0, 10)
			: undefined,
		usedBy: usedBy.length ? usedBy.slice(0, 3) : undefined
	};
}

/** Whether a text holds a name as whole words */
const isIn = (text: string, name: string) => {
	const wanted = normalize(name).trim();
	return wanted.length > 2 && ` ${normalize(text)} `.includes(` ${wanted} `);
};

/** The categories and subcategories that a search names, or that most of what it finds is in */
async function findKinds(
	fetch: typeof globalThis.fetch,
	searches: string[],
	found: DirectoryPlugin[][]
): Promise<string[]> {
	const { allCategories, subcategories } = await loadDirectory(fetch);
	const kinds = [...Object.values(subcategories).flat(), ...allCategories];
	const scores = new Map<string, number>();
	searches.forEach((search, i) => {
		const words = searchWords(search);
		const best = found[i].slice(0, PLUGINS_PER_SEARCH);
		for (const { id, name } of kinds) {
			const isNamed = words.length > 0 && hasEveryWord(normalize(name), words);
			const share =
				best.filter(
					({ category, alsoIn = [], subcategories = [] }) =>
						subcategories.includes(id) || [category, ...alsoIn].includes(id)
				).length / PLUGINS_PER_SEARCH;
			const isCategory = allCategories.some((one) => one.id === id);
			// Categories are broad, so it takes more of the plugins to mean one
			const score = (isNamed ? 1 : 0) + (share >= (isCategory ? 0.75 : 0.5) ? share : 0);
			if (score) scores.set(id, (scores.get(id) ?? 0) + score);
		}
	});
	return [...scores]
		.sort((a, b) => b[1] - a[1])
		.slice(0, MAX_KINDS)
		.map(([id]) => id);
}

/** The plugins that a question calls by name, the longest names first */
async function findNamed(fetch: typeof globalThis.fetch, question: string) {
	const [{ plugins }, departed] = await Promise.all([loadDirectory(fetch), loadDeparted(fetch)]);
	const matches = [...plugins, ...departed].filter(({ name }) => isIn(question, name));
	return matches
		.filter(
			({ name }) =>
				!matches.some((other) => other.name.length > name.length && isIn(other.name, name))
		)
		.slice(0, MAX_NAMED);
}

/** What the people whose setup we show use for what */
const peopleNumbers = (): AnswerNumbers => ({
	page: '/loadouts',
	name: 'Loadouts',
	lines: people.map(({ id, name, summary, uses }) => {
		const tools = uses
			.filter(({ suggested }) => !suggested)
			.map(({ job, tool, plugin }) => `${job}: ${plugin ? `[${tool}](${plugin})` : tool}`);
		return `[${name}](page:/loadouts/${id}): ${summary} Uses, by their own words in public: ${tools.join('; ')}.`;
	})
});

const MAX_LOADOUTS = 40;
/** Loadouts that visitors sent. Their own words stay out, because a stranger could address the agent in them. */
async function loadoutNumbers(fetch: typeof globalThis.fetch): Promise<AnswerNumbers> {
	return {
		page: '/loadouts',
		name: 'Loadouts that visitors sent',
		lines: (await loadLoadouts(fetch))
			.slice(0, MAX_LOADOUTS)
			.map(({ who, plugins, reasons }) => `[${who}](page:${loadoutPath(who)}): Plugins turned on: ${plugins}. With a reason: ${reasons}.`)
	};
}

const MAX_VAULTS = 70;
/** The vaults that people put on GitHub for others, those with the most stars first */
async function vaultNumbers(fetch: typeof globalThis.fetch): Promise<AnswerNumbers> {
	const { vaults } = await loadVaults(fetch);
	return {
		page: '/loadouts',
		name: 'Shared vaults',
		lines: [...vaults]
			.sort((a, b) => b.stars - a.stars)
			.slice(0, MAX_VAULTS)
			.map(({ id, name, about, use, plugins }) => `[${name}](page:${vaultPath(id)}): ${about} For: ${USES[use]}. Plugins turned on: ${plugins}.`)
	};
}

async function findNumbers(
	fetch: typeof globalThis.fetch,
	[question, ...searches]: string[],
	found: DirectoryPlugin[][],
	topics: AnswerTopic[]
): Promise<AnswerNumbers[]> {
	if (!topics.length) return [];
	const { sheets } = await loadNumbers(fetch);
	const isAboutKinds = topics.some((topic) => ['categories', 'plugins', 'new'].includes(topic));
	const kinds = isAboutKinds ? await findKinds(fetch, searches, found.slice(1)) : [];
	const named = topics.includes('named') ? await findNamed(fetch, question) : [];
	return [
		...(await Promise.all(named.map(({ id }) => readPlugin(fetch, id)))).flat(),
		...sheets.filter(({ topic, about }) =>
			about ? kinds.includes(about) : topics.includes(topic)
		),
		...(topics.includes('people') ? [peopleNumbers(), await loadoutNumbers(fetch), await vaultNumbers(fetch)].filter(({ lines }) => lines.length) : [])
	].map(({ page, name, lines }) => ({ page, name, lines }));
}

/** Everything we know that could help answer a question, found with a few searches */
export async function findFacts(
	fetch: typeof globalThis.fetch,
	searches: string[],
	topics: AnswerTopic[] = []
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
	const numbers = await findNumbers(
		fetch,
		searches,
		found.map(({ plugins }) => plugins),
		topics
	);
	const linked = new Map(pages.map((page) => [page.id, page as { id: string; name: string }]));
	for (const { page, name } of numbers) {
		if (!linked.has(`page:${page}`)) linked.set(`page:${page}`, { id: `page:${page}`, name });
	}
	const named = new Map<string, string>();
	for (const { page, name } of numbers) {
		const [, id] = page.match(/^\/plugins\/([^/]+)$/) ?? [];
		if (id && !plugins.has(id)) named.set(id, name);
	}
	for (const line of numbers.flatMap(({ lines }) => lines)) {
		for (const [, name, id] of line.matchAll(/\[([^[\]]+)\]\(([^()\s]+)\)/g)) {
			if (id.startsWith('page:')) linked.set(id, linked.get(id) ?? { id, name });
			else if (!id.includes(':') && !plugins.has(id)) named.set(id, name);
		}
	}
	return {
		pages: [...linked.values()],
		numbers,
		named: [...named].map(([id, name]) => ({ id, name })),
		guides: guides.map(({ slug, title, answer }) => ({ id: `guide:${slug}`, title, answer })),
		people: people.map(({ id, name }) => ({ id, name })),
		builtIn: [...builtIn],
		plugins: [...plugins.values()].map(describe)
	};
}
