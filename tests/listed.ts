import { readFileSync } from 'node:fs';

interface Listed {
	id: string;
	name: string;
	author: string;
	category: string;
	downloads: number;
	birthdate?: string;
}

const { plugins }: { plugins: Listed[] } = JSON.parse(
	readFileSync('static/observatory/plugin-directory.json', 'utf-8')
);
const makerOf: Record<string, string> = JSON.parse(
	readFileSync('static/observatory/page-data/maker-of.json', 'utf-8')
);
const ids = new Set<string>(plugins.map(({ id }) => id));

/**
 * Whether Obsidian still lists a plugin. Plugins leave the list any night, and a test that needs a
 * certain one would then stop the nightly numbers although nothing on the site is wrong.
 */
export const isListed = (id: string) => ids.has(id);

/** The first of these plugins that is still listed, or else the most downloaded plugin of all */
export const firstListed = (...candidates: string[]): string => candidates.find(isListed) ?? mostDownloaded();

/** The plugins with the most downloads that are still listed, for tests that work with any plugin */
export const mostDownloaded = (place = 0): string =>
	[...plugins].sort((a, b) => b.downloads - a.downloads)[place].id;

export const nameOf = (id: string): string => plugins.find((plugin) => plugin.id === id)!.name;

// Much used for years, and their makers have a page
const [first, second, third] = ['dataview', 'templater-obsidian', 'obsidian-excalidraw-plugin', 'quickadd', 'obsidian-icon-folder', 'homepage', mostDownloaded()]
	.filter((id) => isListed(id) && makerOf[id])
	.map((id) => ({ ...plugins.find((plugin) => plugin.id === id)!, maker: makerOf[id] }));

/**
 * A well-known plugin for tests that work with any of them. It is Dataview until that leaves the
 * list. Use this instead of writing down an id.
 */
export const KNOWN = first;
/** More of them, for tests that need two or three */
export const OTHER = second;
export const THIRD = third;

/** Plugins that were counted once or twice so far: some without a first day in the list yet, and some of the newest */
export function justListed(): string[] {
	const dated = plugins.filter(({ birthdate }) => birthdate);
	const newest = dated.reduce((last, { birthdate }) => (birthdate! > last ? birthdate! : last), '');
	return [
		...plugins.filter(({ birthdate }) => !birthdate).slice(0, 3),
		...dated.filter(({ birthdate }) => birthdate === newest).slice(0, 3)
	].map(({ id }) => id);
}

/** One whose page has all its charts: few plugins are found in enough shared vaults, or have a maker with enough others */
export const WITH_EVERY_CHART = [
	'tag-wrangler',
	...[...plugins].sort((a, b) => b.downloads - a.downloads).map(({ id }) => id)
].find((id) => {
	if (!isListed(id)) return false;
	const { next } = JSON.parse(readFileSync(`static/observatory/page-data/plugins/${id}.json`, 'utf-8'));
	return next.together && next.map && next.maker?.tiles;
})!;

/** A plugin with new versions all the time, for the marks of releases on charts */
export const BUSY = firstListed('realclaudian', 'copilot', 'obsidian-excalidraw-plugin', 'smart-connections');

/** The plugin with the most downloads this week, which lists show first */
export const weekLeader: string = JSON.parse(readFileSync('static/observatory/page-data/this-week.json', 'utf-8')).changes
	.leaders[0].name;

/** The most downloaded plugin of a category */
export const leaderOf = (category: string): string =>
	plugins.filter((plugin) => plugin.category === category).reduce((a, b) => (b.downloads > a.downloads ? b : a)).id;
