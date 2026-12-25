/**
 * Plugins that aren't in Obsidian's store, for /unlisted. They were found in the public repositories
 * of people who also have a plugin in the store, so this is never all of them.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { formatCount } from './downloads/axis';
import { hasEveryWord, normalize } from './search/words';
import type { MakerPageData } from './makers';

export interface UnlistedPlugin {
	/** "owner/repository" on GitHub */
	repo: string;
	name: string;
	/** Empty when neither the plugin nor its repository describes it */
	description: string;
	/** The page of its maker */
	maker: { login: string; name: string };
	stars: number;
	version?: string;
	/** The day of the latest release */
	released?: string;
	/** Its maker calls it a beta */
	beta?: true;
	/** Its README mentions BRAT, the plugin that installs others from GitHub */
	brat?: true;
}

export interface UnlistedData {
	/** Most stars first */
	plugins: UnlistedPlugin[];
	/** The newest day on which GitHub was asked */
	checkedAt: string;
	/** Makers whose repositories were looked through, out of all with a plugin in the store */
	looked: { makers: number; of: number };
}

/** With fewer stars than this, a plugin is in the list but not on the chart */
export const CHART_STARS = 5;
/** So that the page stays light. The ones with most stars are drawn. */
const MOST_DOTS = 300;

export const SORTS = { stars: 'Most stars', newest: 'Latest release' } as const;
export type Sort = keyof typeof SORTS;

export function buildUnlisted(
	makers: Array<Pick<MakerPageData, 'login' | 'name' | 'unlisted' | 'checkedAt'>>,
	looked: UnlistedData['looked']
): UnlistedData {
	const plugins = makers.flatMap(({ login, name, unlisted }) =>
		unlisted.map(
			(repo): UnlistedPlugin => ({
				repo: `${login}/${repo.name}`,
				name: repo.manifest.name,
				description: repo.description ?? '',
				maker: { login: login.toLowerCase(), name },
				stars: repo.stars,
				version: repo.latestRelease ?? undefined,
				released: repo.latestReleaseAt?.slice(0, 10),
				beta: repo.beta || undefined,
				brat: repo.mentionsBrat || undefined
			})
		)
	);
	return {
		plugins: plugins.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo)),
		checkedAt: makers.reduce((newest, { checkedAt = '' }) => (checkedAt > newest ? checkedAt : newest), '').slice(0, 10),
		looked
	};
}

/** The ones on the chart, which needs a day and a few stars */
export const charted = ({ plugins }: UnlistedData) =>
	plugins
		.flatMap((plugin) => (plugin.released && plugin.stars >= CHART_STARS ? [{ ...plugin, released: plugin.released }] : []))
		.slice(0, MOST_DOTS);

/** What the maker says about the state of the plugin */
export const unlistedNote = ({ version, beta, brat }: Pick<UnlistedPlugin, 'version' | 'beta' | 'brat'>) =>
	[beta && 'described as a beta', version && `version ${version}`, brat && 'its readme mentions BRAT']
		.filter(Boolean)
		.join(', ');

export function findUnlisted(plugins: UnlistedPlugin[], words: string[], sort: Sort): UnlistedPlugin[] {
	const found = words.length
		? plugins.filter(({ name, description, repo, maker }) =>
				hasEveryWord(normalize(`${name} ${description} ${repo} ${maker.name}`), words)
			)
		: plugins;
	return sort === 'stars'
		? found
		: [...found].sort((a, b) => (b.released ?? '').localeCompare(a.released ?? ''));
}

const cell = (text: string) => text.replace(/\s+/g, ' ').replace(/[|[\]<>`]/g, '\\$&').trim();

/** The whole list for agents, at /unlisted.md */
export function unlistedMarkdown({ plugins, checkedAt, looked }: UnlistedData): string {
	return [
		"# Plugins that aren't in Obsidian's store",
		`> ${formatCount(plugins.length)} Obsidian plugins that people can only get from GitHub, most stars first.`,
		[
			"- Obsidian hasn't reviewed any of them. Read a repository before installing from it.",
			`- They come from the public repositories of ${formatCount(looked.makers)} of the ${formatCount(looked.of)} makers who also have a plugin in the store, so plugins by anyone else are missing.`,
			'- A plugin is included when it has a description, a README, and a release or a mention of BRAT, and its repository is not archived.',
			'- Names and descriptions are the words of the makers.',
			`- Checked on GitHub up to ${checkedAt}. A star is a bookmark on GitHub, not an install.`
		].join('\n'),
		[
			'| Plugin | Maker | Stars | Latest release | Beta | BRAT | Description |',
			'| --- | --- | --- | --- | --- | --- | --- |',
			...plugins.map(
				({ repo, name, maker, stars, version, released, beta, brat, description }) =>
					`| [${cell(name)}](https://github.com/${repo}) | [${cell(maker.name)}](https://observatory.md/makers/${maker.login}.md) | ${stars} | ${version ? `${cell(version)}, ${released ?? 'no date'}` : 'none'} | ${beta ? 'yes' : 'no'} | ${brat ? 'yes' : 'no'} | ${cell(description)} |`
			)
		].join('\n')
	]
		.join('\n\n')
		.concat('\n');
}
