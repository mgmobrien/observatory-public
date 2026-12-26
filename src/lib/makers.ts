/**
 * The people and groups who make plugins, for /makers.
 *
 * A maker is a GitHub account that owns the repositories of two or more plugins. Accounts are
 * unique, while two people can publish under the same name, so plugins are never joined by name.
 * Someone with one plugin has a page when there is more to show than the plugin's own page does:
 * see `pagesFor`.
 * Plugins that left Obsidian's list count too, so that a page doesn't come and go with them.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import type { PluginAward } from './awards';
import type { ComparedPlugin } from './next-plugins';
import type { Tiled } from './page-data';
import type { TypicalChange } from './downloads/change';
import { nameSlug } from './plugin-names';
import { TELL_US } from './requests/agents';
import { formatCount } from './downloads/axis';
import {
	buildSeries,
	sumRange,
	toDate,
	toDay,
	type DownloadSeries
} from './downloads/series';
import { latestIsClear, newReleases, type DownloadPoint, type PluginHistory } from './utils/plugin-history';

export const MIN_PLUGINS = 2;

export interface MakerRepo {
	name: string;
	description: string | null;
	stars: number;
	pushedAt: string | null;
	createdAt: string;
	language: string | null;
	archived: boolean;
}

/** Written by collect_github_makers.py */
export interface MakerAccount {
	login: string;
	checkedAt: string;
	status: 'ok' | 'not_found';
	type?: 'User' | 'Organization';
	publicRepos?: number;
	repos?: MakerRepo[];
	unlisted?: UnlistedRepo[];
}

/** A plugin that Obsidian's list has never held, as its repository describes it */
export interface UnlistedRepo extends MakerRepo {
	/** Show `description` of the repository instead: `buildMakers` puts the better of the two there */
	manifest: { id: string; name: string; version: string; description: string };
	releases: number;
	latestRelease: string | null;
	latestReleaseAt: string | null;
	readmeLength: number;
	/** BRAT is the plugin that people use to install plugins from GitHub */
	mentionsBrat: boolean;
	beta: boolean;
}

/** Written by process-makers.ts */
export interface MakersFile {
	/** Logins in lowercase that have a page. One that has had a page keeps it. */
	pages: string[];
	/** By plugin id: commits by others who make plugins, by login */
	people: Record<string, Record<string, number>>;
	/** By organization in lowercase: its public members who make plugins */
	members: Record<string, string[]>;
	/** By login in lowercase */
	accounts: Record<string, MakerAccount>;
	/**
	 * By login in lowercase: one of the plugins of an account that had a page until its plugins
	 * moved to another account, often because it was renamed. Its address leads to where they are.
	 */
	moved?: Record<string, string>;
}

/** What `buildMakers` needs to know about each plugin */
export interface PluginSource {
	id: string;
	name: string;
	author: string;
	/** The author before the plugin moved to another account */
	earlierAuthor?: string;
	description: string;
	category?: { id: string; name: string };
	repo?: string;
	total: number | null;
	history?: PluginHistory;
	points: DownloadPoint[];
	stars?: number;
	/** Set for a plugin that is no longer in Obsidian's list */
	lastListed?: string;
}

export interface MakerPlugin {
	id: string;
	name: string;
	description: string;
	category?: { id: string; name: string };
	/** The author it had before it moved to this account, when that was someone else */
	earlierAuthor?: string;
	repo: string;
	week: number | null;
	total: number | null;
	since?: string;
	/** Downloads a week up to the newest day. Newest last, and shorter than the chart for a young plugin. */
	weekly: Array<number | null>;
	/** Positions in `weekly` of jumps that look like corrections, which don't set the scale */
	jumps: number[];
	/** New versions by weeks before the newest one */
	releases: Array<[weeksAgo: number, versions: string[]]>;
	latest?: [version: string, date: string];
	stars?: number;
	/** Last push to the repository */
	pushedAt?: string;
	archived?: boolean;
}

/** Someone who has worked on the same plugins */
export interface MakerPerson {
	/** The address of their page */
	login: string;
	name: string;
	/** How many plugins they have in Obsidian's list */
	count: number;
	/** Their most downloaded ones, with total downloads */
	plugins: Array<{ id: string; name: string; total: number }>;
}

/** A plugin that ties the maker to someone else */
export interface SharedPlugin {
	id: string;
	name: string;
	repo: string;
	/** Set when it belongs to someone else and this maker works on it */
	owner?: string;
	/** Commits by login: by the others on the maker's own plugin, or by the maker on someone else's */
	commits: Record<string, number>;
}

/**
 * What we wrote about a maker, from what they publish about themselves. The rules for it are in
 * docs/maker-profiles.md. Kept in static/observatory/maker-profiles.json, by login in lowercase.
 */
export interface MakerProfile {
	summary: string;
	/** `id` is set for a plugin in Obsidian's list */
	projects: Array<{ id?: string; name: string; url: string; text: string }>;
	now?: string;
	about?: string;
	/** As they give it on their public profile, never finer than a city */
	place?: string;
	/** Pages where they say it themselves. Empty when the profile is only about their projects. */
	sources: string[];
	writtenAt: string;
}

export interface MakerPageData {
	/** As GitHub writes it. The address uses it in lowercase. */
	login: string;
	name: string;
	type?: MakerAccount['type'];
	dataDate: string;
	/** Most downloaded this week first */
	plugins: MakerPlugin[];
	/** Monthly awards of these plugins, newest first */
	awards?: PluginAward[];
	departed: Array<{ id: string; name: string; lastListed: string }>;
	week: number | null;
	/**
	 * Change on the week before, where 0.1 is 10% more. null when plugins too new to compare hold
	 * more than a small part of the week's downloads.
	 */
	change: number | null;
	total: number;
	/** Has two or more plugins, counting departed ones. Only these are ranked. */
	several: boolean;
	/** Place among all makers on /makers by downloads this week */
	rank?: { rank: number; of: number };
	/** Those they have most commits in common with, first */
	people: MakerPerson[];
	shared: SharedPlugin[];
	/** All makers who worked on this one's plugins, and all plugins of others that this one worked on */
	helpers: number;
	helped: number;
	/** The organizations they belong to, or for an organization its members */
	groups: Array<{ login: string; name: string }>;
	/** Plugins that are not in Obsidian's list, most stars first */
	unlisted: UnlistedRepo[];
	/** Public work besides these plugins, most stars first */
	otherRepos: MakerRepo[];
	publicRepos?: number;
	/** The day GitHub was asked */
	checkedAt?: string;
	profile?: MakerProfile;
	/** They sent us what they use, which has a page */
	loadout?: true;
	/** Missing when fewer than two of the plugins have weeks to compare */
	compare?: MakerComparison;
}

export interface MakerComparison {
	/** The most downloaded one, which the chart sets the others beside */
	own: ComparedPlugin;
	others: ComparedPlugin[];
	category?: { id: string; name: string };
}

export interface MakerSummary {
	login: string;
	/** Place by downloads this week, among makers of several plugins */
	place?: number;
	name: string;
	plugins: number;
	top: { id: string; name: string };
	week: number;
	change: number | null;
	total: number;
}

export interface MakersIndex {
	typical: TypicalChange | null;
	dataDate: string;
	/** Most downloaded this week first */
	makers: MakerSummary[];
	tiles: Array<Tiled & { id: string; name: string; value: number; change: number | null }>;
}

/** Where System 3 publishes that it can be reached, on https://system3.md/contact */
export const CONTACT_EMAIL = 'contact@system3.md';
/** What fills in the account on /take-ownership, after the # so that it isn't sent to the server */
export const OWNER_KEY = 'maker';
export const ownershipPath = (login: string) => `/take-ownership#${OWNER_KEY}=${encodeURIComponent(login)}`;
/** What owners put on their GitHub profile, which only they can do */
export const ownershipLine = (login: string) => `I own observatory.md${makerPath(login)}`;
export const ownershipEmail = (login: string, wish: string) =>
	`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
		`My page on Observatory${login ? `: ${login}` : ''}`
	)}&body=${encodeURIComponent(
		[
			`I'd like to take ownership of my page${login ? `, https://observatory.md${makerPath(login)}` : ' on Observatory'}.`,
			wish.trim() || 'What I would like to change: ',
			login
				? `I've put this line on https://github.com/${login}: ${ownershipLine(login)}`
				: 'My GitHub account: '
		].join('\n\n')
	)}`;

export const makerPath = (login: string) => `/makers/${login.toLowerCase()}`;

/** Share of the week's downloads that the change on the week before has to cover */
const MIN_COMPARED = 0.9;
/** Repositories worth naming: someone starred them, or they had work in the past year */
const NOTABLE_STARS = 5;
const MAX_OTHER_REPOS = 6;
const YEAR = 365;
/** Fewer commits than this are a small fix, not working on a plugin together */
export const MIN_COMMITS = 3;
/** Stars that make another project a reason for a page of its own */
const PAGE_STARS = 10;
const MAX_PEOPLE = 8;
const MAX_SHARED = 10;
const MAX_THEIR_PLUGINS = 4;

/** With more makers than this in a repository, its history was copied from somewhere else */
const MAX_HELPERS = 50;

/**
 * Commits by other makers on each plugin, without those that came along with copied history.
 *
 * Many plugins start as a copy of Obsidian's sample plugin and keep its history, so its authors
 * seem to have worked on all of them. It shows in the numbers: the same person has exactly the same
 * number of commits in several repositories. Such a number says nothing, and when it is common,
 * neither do lower ones, which come from older copies.
 */
export function sharedWork(
	links: Record<string, Record<string, number>>,
	repos: Map<string, string>
): MakersFile['people'] {
	const helpers = Object.entries(links)
		.filter(([id, commits]) => repos.has(id) && Object.keys(commits).length <= MAX_HELPERS)
		.map(([id, commits]) => {
			const owner = ownerOf(repos.get(id)!).toLowerCase();
			return [id, Object.entries(commits).filter(([login]) => login.toLowerCase() !== owner)] as const;
		});

	const seen = new Map<string, Map<number, number>>();
	for (const [, commits] of helpers) {
		for (const [login, count] of commits) {
			const counts = seen.get(login) ?? new Map<number, number>();
			seen.set(login, counts.set(count, (counts.get(count) ?? 0) + 1));
		}
	}
	const isCopied = (login: string, count: number) =>
		[...seen.get(login)!].some(
			([other, times]) => (times >= 6 && count <= other) || (times >= 3 && count === other && count >= 10)
		);

	return Object.fromEntries(
		helpers
			.map(([id, commits]) => [
				id,
				Object.fromEntries(
					commits.filter(([login, count]) => count >= MIN_COMMITS && !isCopied(login, count))
				)
			] as const)
			.filter(([, commits]) => Object.keys(commits).length)
	);
}

/**
 * Everything the pages are made from, without the people who asked to be removed: their plugins'
 * repositories, their accounts, their organizations and their work on the plugins of others.
 */
export function withoutRemoved(
	removed: string[],
	{ repos, accounts, commits, members, pages }: {
		repos: Map<string, string>;
		accounts: MakersFile['accounts'];
		commits: MakersFile['people'];
		members: MakersFile['members'];
		pages: string[];
	}
) {
	const gone = new Set(removed.map((login) => login.toLowerCase()));
	const stays = (login: string) => !gone.has(login.toLowerCase());
	const entries = <T>(all: Record<string, T>) => Object.entries(all).filter(([login]) => stays(login));
	return {
		repos: new Map([...repos].filter(([, repo]) => stays(ownerOf(repo)))),
		accounts: Object.fromEntries(entries(accounts)),
		commits: Object.fromEntries(
			Object.entries(commits).map(([id, people]) => [id, Object.fromEntries(entries(people))])
		),
		members: Object.fromEntries(entries(members).map(([group, logins]) => [group, logins.filter(stays)])),
		pages: pages.filter(stays)
	};
}

/** What Obsidian's sample plugin says about itself. Many makers never replace it. */
const SAMPLE_TEXT = /\bsample plugin for obsidian\b|\bdemonstrates some of the capabilities of the obsidian api\b/i;

/** An unlisted plugin's own words, or else what its repository says. Empty when neither describes it. */
export const unlistedDescription = ({ manifest, description }: UnlistedRepo) =>
	[manifest.description, description ?? ''].find((text) => text.trim() && !SAMPLE_TEXT.test(text)) ?? '';

/** Whether a plugin that isn't listed is meant for others: it is explained and can be installed */
export const isPresentable = ({ archived, manifest, readmeLength, releases, mentionsBrat }: UnlistedRepo) =>
	!archived &&
	!!manifest.description &&
	// Left from a template, by a library that plugins share
	manifest.name !== 'PLACEHOLDER' &&
	!/\bnot a real plugin\b/i.test(manifest.description) &&
	readmeLength >= 300 && (releases > 0 || mentionsBrat);

/**
 * Who gets a page: makers of several plugins, and makers of one who also have an unlisted plugin,
 * a project that people starred, or plugins they work on with others.
 */
export function pagesFor(
	repos: Map<string, string>,
	{ accounts, people }: Pick<MakersFile, 'accounts' | 'people'>,
	previous: string[]
): string[] {
	const owned = new Map<string, Set<string>>();
	for (const repo of repos.values()) {
		const [login, name] = repo.toLowerCase().split('/');
		owned.set(login, (owned.get(login) ?? new Set()).add(name));
	}
	const counts = new Map<string, number>();
	for (const repo of repos.values()) {
		const login = ownerOf(repo).toLowerCase();
		counts.set(login, (counts.get(login) ?? 0) + 1);
	}
	const pages = new Set(previous.filter((login) => owned.has(login)));
	for (const [login, count] of counts) if (count >= MIN_PLUGINS) pages.add(login);
	for (const [id, commits] of Object.entries(people)) {
		for (const login of Object.keys(commits)) pages.add(login.toLowerCase());
		if (repos.has(id)) pages.add(ownerOf(repos.get(id)!).toLowerCase());
	}
	for (const [login, { repos: projects = [], unlisted = [] }] of Object.entries(accounts)) {
		if (!owned.has(login)) continue;
		const others = projects.filter(
			({ name, stars }) => stars >= PAGE_STARS && !name.startsWith('.') && !owned.get(login)!.has(name.toLowerCase())
		);
		if (others.length || unlisted.some(isPresentable)) pages.add(login);
	}
	return [...pages].filter((login) => owned.has(login)).sort();
}

const ownerOf = (repo: string) => repo.split('/')[0];
/** Some people give an email address as their name, which we don't show */
const clean = (author: string) =>
	/\S@\S+\.\S/.test(author) ? '' : author.trim().replace(/^@/, '');

/** The name most of the plugins give, or the account's own when they don't agree */
export function makerName(login: string, authors: string[]): string {
	const counts = new Map<string, { name: string; count: number }>();
	for (const author of authors.map(clean).filter(Boolean)) {
		const entry = counts.get(author.toLowerCase()) ?? { name: author, count: 0 };
		counts.set(author.toLowerCase(), { ...entry, count: entry.count + 1 });
	}
	const [first] = [...counts.values()].sort((a, b) => b.count - a.count);
	return first && first.count * 2 > authors.length ? first.name : login;
}

/**
 * Downloads by week, on the same weeks for every plugin. One whose counts stopped earlier is cut
 * at a day on which a week ends.
 */
function alignedSeries(points: DownloadPoint[], dataDate: string): [DownloadSeries, number] | null {
	if (!points.length) return null;
	const end = toDay(dataDate);
	const behind = Math.ceil((end - toDay(points[points.length - 1].date)) / 7);
	const weeksBehind = end - toDay(points[points.length - 1].date) < 7 ? 0 : behind;
	const last = toDate(end - 7 * weeksBehind);
	const series = buildSeries(
		points.filter(({ date }) => date <= last),
		last
	);
	return series && [series, weeksBehind];
}

export function buildMakers(
	sources: PluginSource[],
	{ accounts, pages, people, members }: MakersFile,
	dataDate: string
) {
	const byLogin = new Map<string, Array<PluginSource & { repo: string }>>();
	for (const source of sources) {
		const { repo } = source;
		const earlier = clean(source.earlierAuthor ?? '');
		if (!repo?.includes('/')) continue;
		const plugin = {
			...source,
			repo,
			earlierAuthor:
				earlier && earlier.toLowerCase() !== clean(source.author).toLowerCase() ? earlier : undefined
		};
		const key = ownerOf(repo).toLowerCase();
		byLogin.set(key, [...(byLogin.get(key) ?? []), plugin]);
	}

	const hasPage = new Set(pages);
	const loginOf = (key: string) => accounts[key]?.login ?? ownerOf(byLogin.get(key)![0].repo);
	const nameOf = (key: string) => {
		const owned = byLogin.get(key)!;
		const listed = owned.filter(({ lastListed }) => !lastListed);
		return makerName(
			loginOf(key),
			(listed.length ? listed : owned).map(({ author }) => author)
		);
	};
	const circles = findCircles(byLogin, people, hasPage, nameOf);
	const groups = new Map<string, string[]>();
	for (const [group, logins] of Object.entries(members)) {
		for (const login of logins.map((login) => login.toLowerCase())) {
			if (![group, login].every((key) => byLogin.has(key) && hasPage.has(key))) continue;
			groups.set(group, [...(groups.get(group) ?? []), login]);
			groups.set(login, [...(groups.get(login) ?? []), group]);
		}
	}

	const makers: MakerPageData[] = [];
	for (const [key, owned] of byLogin) {
		if (!hasPage.has(key)) continue;

		const account = accounts[key];
		const login = loginOf(key);
		const repos = new Map(account?.repos?.map((repo) => [repo.name.toLowerCase(), repo]));
		const listed = owned.filter(({ lastListed }) => !lastListed);
		const compared = { value: 0, previous: 0, week: 0 };
		const plugins = listed.map((source): MakerPlugin => {
			const aligned = alignedSeries(source.points, dataDate);
			const current = aligned && aligned[1] === 0 ? aligned[0] : null;
			const both = current && sumRange(current, 'week').compared;
			if (both) {
				compared.value += both.value;
				compared.previous += both.previous;
				compared.week += sumRange(current!, 'week').value ?? 0;
			}
			const repo = repos.get(source.repo.split('/')[1].toLowerCase());
			const weekly = aligned
				? [...aligned[0].weekly, ...new Array<null>(aligned[1]).fill(null)]
				: [];
			const weeksAgo = (date: string) => Math.floor((toDay(dataDate) - toDay(date)) / 7);
			const versions = source.history?.versions ?? [];
			const released = newReleases(versions);
			const releases = new Map<number, string[]>();
			for (const [version, date] of released) {
				releases.set(weeksAgo(date), [...(releases.get(weeksAgo(date)) ?? []), version]);
			}
			return {
				id: source.id,
				name: source.name,
				description: source.description,
				category: source.category,
				earlierAuthor: source.earlierAuthor,
				repo: source.repo,
				week: current && sumRange(current, 'week').value,
				total: source.total,
				since: source.points[0]?.date,
				weekly,
				jumps: [
					...new Set(
						aligned?.[0].steps
							.filter(({ change }) => change > 0)
							.map(({ date }) => weekly.length - 1 - weeksAgo(date))
					)
				],
				releases: [...releases],
				latest: latestIsClear(versions) ? released.at(-1) : undefined,
				stars: repo?.stars ?? source.stars,
				pushedAt: repo?.pushedAt ?? undefined,
				archived: repo?.archived || undefined
			};
		});
		plugins.sort(
			(a, b) => (b.week ?? -1) - (a.week ?? -1) || (b.total ?? 0) - (a.total ?? 0) || a.name.localeCompare(b.name)
		);

		const unlisted = (account?.unlisted ?? [])
			.filter(isPresentable)
			.map((repo) => ({ ...repo, description: unlistedDescription(repo) || null }));
		const pluginRepos = new Set(
			[...owned.map(({ repo }) => repo.split('/')[1]), ...unlisted.map(({ name }) => name)].map((name) =>
				name.toLowerCase()
			)
		);
		const recent = toDate(toDay(dataDate) - YEAR);
		const known = plugins.filter(({ week }) => week !== null);
		const week = known.length ? known.reduce((sum, { week }) => sum + week!, 0) : null;
		makers.push({
			login,
			name: nameOf(key),
			type: account?.type,
			several: owned.length >= MIN_PLUGINS,
			dataDate,
			plugins,
			departed: owned
				.filter(({ lastListed }) => lastListed)
				.map(({ id, name, lastListed }) => ({ id, name, lastListed: lastListed! }))
				.sort((a, b) => b.lastListed.localeCompare(a.lastListed)),
			week,
			change:
				compared.previous && compared.week >= MIN_COMPARED * week! ? compared.value / compared.previous - 1 : null,
			total: plugins.reduce((sum, { total }) => sum + (total ?? 0), 0),
			...(circles.get(key) ?? { people: [], shared: [], helpers: 0, helped: 0 }),
			groups: (groups.get(key) ?? []).map((login) => ({ login, name: nameOf(login) })),
			unlisted: unlisted.sort(
				(a, b) => b.stars - a.stars || (b.pushedAt ?? '').localeCompare(a.pushedAt ?? '')
			),
			otherRepos: [...repos.values()]
				.filter(
					({ name, stars, pushedAt }) =>
						!pluginRepos.has(name.toLowerCase()) &&
						!name.startsWith('.') &&
						name.toLowerCase() !== 'dotfiles' &&
						(stars >= NOTABLE_STARS || (pushedAt ?? '') >= recent)
				)
				.sort((a, b) => b.stars - a.stars || (b.pushedAt ?? '').localeCompare(a.pushedAt ?? ''))
				.slice(0, MAX_OTHER_REPOS),
			publicRepos: account?.publicRepos,
			checkedAt: account?.status === 'ok' ? account.checkedAt.slice(0, 10) : undefined
		});
	}

	makers.sort((a, b) => (b.week ?? -1) - (a.week ?? -1) || b.total - a.total || a.login.localeCompare(b.login));
	const ranked = makers.filter(({ week, several }) => several && week !== null);
	for (const maker of ranked) {
		// Equal counts share a place
		const rank = ranked.findIndex(({ week }) => week === maker.week) + 1;
		maker.rank = { rank, of: ranked.length };
	}
	return makers;
}

type Circle = Pick<MakerPageData, 'people' | 'shared' | 'helpers' | 'helped'>;

/** For each maker, the people tied to them by commits, and the plugins that do it */
function findCircles(
	byLogin: Map<string, PluginSource[]>,
	people: MakersFile['people'],
	hasPage: Set<string>,
	nameOf: (key: string) => string
): Map<string, Circle> {
	const ownerOfPlugin = new Map<string, string>();
	const known = new Map<string, { name: string; repo: string }>();
	for (const [key, owned] of byLogin) {
		for (const { id, name, repo } of owned) {
			ownerOfPlugin.set(id, key);
			known.set(id, { name, repo: repo! });
		}
	}

	/** By maker, then by the other person: commits on each plugin */
	const ties = new Map<string, Map<string, Array<{ id: string; owner?: string; commits: number }>>>();
	const tie = (from: string, to: string, link: { id: string; owner?: string; commits: number }) => {
		const mine = ties.get(from) ?? new Map();
		ties.set(from, mine.set(to, [...(mine.get(to) ?? []), link]));
	};
	for (const [id, commits] of Object.entries(people)) {
		const owner = ownerOfPlugin.get(id);
		if (!owner || !hasPage.has(owner)) continue;
		for (const [login, count] of Object.entries(commits)) {
			const helper = login.toLowerCase();
			if (helper === owner || !byLogin.has(helper) || !hasPage.has(helper)) continue;
			tie(owner, helper, { id, commits: count });
			tie(helper, owner, { id, owner, commits: count });
		}
	}

	const sum = (links: Array<{ commits: number }>) => links.reduce((all, { commits }) => all + commits, 0);
	const circles = new Map<string, Circle>();
	for (const [key, mine] of ties) {
		const closest = [...mine].sort(([a, x], [b, y]) => sum(y) - sum(x) || a.localeCompare(b)).slice(0, MAX_PEOPLE);
		const shared = new Map<string, SharedPlugin>();
		for (const [login, links] of closest) {
			for (const { id, owner, commits } of links) {
				const plugin = shared.get(id) ?? { id, ...known.get(id)!, owner, commits: {} };
				plugin.commits[login] = commits;
				shared.set(id, plugin);
			}
		}
		const kept = [...shared.values()]
			.sort(
				(a, b) =>
					Object.values(b.commits).reduce((x, y) => x + y) - Object.values(a.commits).reduce((x, y) => x + y)
			)
			.slice(0, MAX_SHARED);
		circles.set(key, {
			shared: kept,
			helpers: [...mine.values()].filter((links) => links.some(({ owner }) => !owner)).length,
			helped: [...mine.values()].flat().filter(({ owner }) => owner).length,
			people: closest
				.filter(([login]) => kept.some(({ commits }) => commits[login]))
				.map(([login]) => {
					const listed = byLogin.get(login)!.filter(({ lastListed }) => !lastListed);
					return {
						login,
						name: nameOf(login),
						count: listed.length,
						plugins: listed
							.map(({ id, name, total }) => ({ id, name, total: total ?? 0 }))
							.sort((a, b) => b.total - a.total)
							.slice(0, MAX_THEIR_PLUGINS)
					};
				})
		});
	}
	return circles;
}

/** Makers by the name an address might use, as in /makers/michael-brenan. Shared names lead nowhere. */
export function buildMakerNames(makers: Array<Pick<MakerPageData, 'login' | 'name'>>) {
	const names = new Map<string, string | null>();
	for (const { login, name } of makers) {
		const slug = nameSlug(name);
		if (slug) names.set(slug, names.has(slug) ? null : login.toLowerCase());
	}
	for (const { login } of makers) names.delete(login.toLowerCase());
	return Object.fromEntries([...names].filter((entry): entry is [string, string] => entry[1] !== null));
}

/** The page's opening, right under the maker's name. The same rule writes it for everyone. */
export function makerOpening(maker: MakerPageData): string {
	const { plugins, week, change } = maker;
	if (!plugins.length || week === null) return makerHeadline(maker);
	return `${formatCount(week)} ${week === 1 ? 'download' : 'downloads'} this week${changeText(change)}`;
}

function changeText(change: number | null): string {
	if (change === null) return '';
	const percent = Math.round(change * 100);
	if (percent === 0) return ', about the same as the week before';
	return `, ${percent > 0 ? 'up' : 'down'} ${formatCount(Math.abs(percent))}% on the week before`;
}

/** The same as a sentence that stands alone, for search results and Markdown */
export function makerHeadline({ name, plugins, week, change }: MakerPageData): string {
	if (!plugins.length) return `${name} has no plugins in Obsidian's list at the moment`;
	if (week === null) return `We have no download counts for ${name}'s plugins this week`;
	const downloads = `${formatCount(week)} ${week === 1 ? 'time' : 'times'} this week${changeText(change)}`;
	const [top] = plugins;
	if (plugins.length === 1) return `${name}'s plugin ${top.name} was downloaded ${downloads}`;
	return `${name}'s ${formatCount(plugins.length)} plugins were downloaded ${downloads}`;
}

/** Follows the headline: how the downloads divide, when one plugin has most of them */
export function makerNote({ plugins, week }: MakerPageData): string | undefined {
	if (!week || plugins.length < 2 || !plugins[0].week) return;
	const share = plugins[0].week / week;
	if (share < 0.5) return;
	return `${plugins[0].name} accounts for ${share > 0.99 ? 'nearly all' : `${Math.round(share * 100)}%`} of the downloads of their ${plugins.length} plugins.`;
}

/** Table cells written by other people must not break the table */
const cell = (text: string) => text.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
const orUnknown = (value: number | null) => (value === null ? 'unknown' : formatCount(value));

export function makerMarkdown(maker: MakerPageData): string {
	const { login, name, dataDate, plugins, departed, otherRepos, checkedAt, rank } = maker;
	const sections = [
		`# ${cell(name)}`,
		`> ${cell(makerHeadline(maker))}.`,
		[
			`- GitHub account: https://github.com/${login}`,
			`- Reported downloads in total: ${formatCount(maker.total)}`,
			...(rank
				? [`- Rank by downloads this week: ${rank.rank} of ${formatCount(rank.of)} makers of several plugins`]
				: []),
			`- Download counts through ${dataDate}, which include updates, so they are not users.`
		].join('\n')
	];
	const { profile } = maker;
	if (profile) {
		sections.push(
			'## About',
			[profile.summary, profile.about, profile.now].filter(Boolean).join(' '),
			profile.projects
				.map(
					({ id, name, url, text }) =>
						`- [${cell(name)}](${id ? `https://observatory.md/plugins/${id}.md` : url}): ${cell(text)}`
				)
				.join('\n'),
			[
				...(profile.place ? [`- Place, as they give it: ${cell(profile.place)}`] : []),
				`- Written by Observatory on ${profile.writtenAt} from ${[...profile.sources, 'the pages of these projects'].join(', ').replace(/, (?=[^,]*$)/, ' and ')}`
			].join('\n')
		);
	}
	if (plugins.length) {
		sections.push(
			'## Plugins',
			[
				'| Plugin | Id | Downloads, last 7 days | Downloads, total | Latest version | First seen | Last push to GitHub |',
				'| --- | --- | --- | --- | --- | --- | --- |',
				...plugins.map(
					({ id, name, week, total, latest, pushedAt }) =>
						`| ${cell(name)} | \`${id}\` | ${orUnknown(week)} | ${orUnknown(total)} | ${latest ? cell(latest[0]) : 'unknown'} | ${latest?.[1] ?? 'unknown'} | ${pushedAt?.slice(0, 10) ?? 'unknown'} |`
				)
			].join('\n'),
			'"First seen" is the day the version first appeared in Obsidian\'s stats. More on each plugin: https://observatory.md/plugins/{id}.md'
		);
	}
	if (otherRepos.length) {
		sections.push(
			'## Other public projects on GitHub',
			otherRepos
				.map(
					({ name, description, stars, pushedAt }) =>
						`- [${cell(name)}](https://github.com/${login}/${name}): ${description ? `${cell(description)} ` : ''}(${formatCount(stars)} stars, last push ${pushedAt?.slice(0, 10) ?? 'unknown'})`
				)
				.join('\n')
		);
	}
	if (maker.unlisted.length) {
		sections.push(
			"## Plugins that are not in Obsidian's list",
			maker.unlisted
				.map(
					({ name, manifest, description, latestRelease, beta }) =>
						`- [${cell(manifest.name)}](https://github.com/${login}/${name}): ${description ? `${cell(description)} ` : ''}(${latestRelease ? `latest release ${cell(latestRelease)}` : 'no releases'}${beta ? ', described as a beta' : ''})`
				)
				.join('\n')
		);
	}
	if (maker.shared.length) {
		const names = new Map(maker.people.map(({ login, name }) => [login, name]));
		sections.push(
			'## Plugins they work on with other makers',
			maker.shared
				.map(({ id, name: plugin, owner, commits }) =>
					owner
						? `- ${cell(plugin)} (\`${id}\`) by [${cell(names.get(owner)!)}](https://observatory.md/makers/${owner}): ${formatCount(commits[owner])} commits by ${cell(name)}`
						: `- ${cell(plugin)} (\`${id}\`): ${Object.entries(commits)
								.map(
									([login, count]) =>
										`[${cell(names.get(login)!)}](https://observatory.md/makers/${login}) ${formatCount(count)} commits`
								)
								.join(', ')}`
				)
				.join('\n')
		);
	}
	if (departed.length) {
		sections.push(
			"## No longer in Obsidian's list",
			departed.map(({ id, name, lastListed }) => `- ${cell(name)} (\`${id}\`), last listed ${lastListed}`).join('\n')
		);
	}
	if (checkedAt) sections.push(`GitHub was checked on ${checkedAt}.`);
	sections.push(TELL_US);
	return `${sections.join('\n\n')}\n`;
}
