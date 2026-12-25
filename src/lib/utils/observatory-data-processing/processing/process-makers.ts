// src/lib/utils/observatory-data-processing/processing/process-makers.ts
// Writes static/observatory/makers.json, for the pages at /makers: what is known about the
// GitHub accounts behind the plugins, who works together, and who gets a page.
import fs from 'fs';
import { join } from 'path';
import { isBlocked, isBlockedRepo } from './blocked-plugins';
import { isPresentable, pagesFor, sharedWork, withoutRemoved, type MakersFile } from '../../../makers';

/** What collect_github_makers.py saves: people by "@organization", or commits by plugin id */
type Links = Record<string, { people: string[] | Record<string, number> }>;

const RAW_DIR = join(process.cwd(), 'src/lib/data/observatory-raw');
const METADATA_DIR = join(RAW_DIR, 'obsidian-plugins-metadata');
const ACCOUNTS_FILE = join(RAW_DIR, 'github-makers/makers.json');
const LINKS_FILE = join(RAW_DIR, 'github-makers/links.json');
const DEPARTED_FILE = join(process.cwd(), 'static/observatory/departed-plugins.json');
/** GitHub logins of people who asked to have their page removed. See docs/maker-profiles.md. */
const REMOVED_FILE = join(process.cwd(), 'src/lib/data/removed-makers.json');
const OUTPUT_FILE = join(process.cwd(), 'static/observatory/makers.json');

const readJson = <T>(path: string): T => JSON.parse(fs.readFileSync(path, 'utf-8'));
const ownerOf = (repo = '') => repo.split('/')[0].toLowerCase();

const lists = fs
	.readdirSync(METADATA_DIR)
	.filter((file) => file.endsWith('.json'))
	.sort();
const newest = lists.at(-1)!;
const listed = readJson<Array<{ id: string; repo: string }>>(
	join(METADATA_DIR, newest)
).filter((plugin) => !isBlocked(plugin));
const saved = fs.existsSync(ACCOUNTS_FILE)
	? readJson<MakersFile['accounts']>(ACCOUNTS_FILE)
	: {};
const departed = readJson<{ plugins: Record<string, { repo?: string }> }>(DEPARTED_FILE).plugins;

const allRepos = new Map(
	Object.entries(departed).flatMap(([id, { repo }]) => (repo ? [[id, repo] as const] : []))
);
for (const { id, repo } of listed) if (repo?.includes('/')) allRepos.set(id, repo);

// Blocked plugins stay out here too, whether they are listed, unlisted or an ordinary repository.
// An unlisted plugin can also have joined the list since GitHub was asked.
const known = new Set([...listed.map(({ id }) => id), ...Object.keys(departed)]);
for (const [owner, account] of Object.entries(saved)) {
	const allowed = ({ name }: { name: string }) => !isBlockedRepo(`${owner}/${name}`);
	account.repos = account.repos?.filter(allowed);
	account.unlisted = account.unlisted?.filter(
		(repo) => allowed(repo) && !isBlocked({ id: repo.manifest.id }) && !known.has(repo.manifest.id)
	);
}

// Commits by others on a plugin, and the public members of organizations
const links = fs.existsSync(LINKS_FILE) ? readJson<Links>(LINKS_FILE) : {};
const allMembers: MakersFile['members'] = {};
const allCommits: Record<string, Record<string, number>> = {};
for (const [key, { people }] of Object.entries(links)) {
	if (!Array.isArray(people)) allCommits[key] = people;
	else if (people.length) allMembers[key.slice(1)] = people;
}

// People who asked for it have no page
const removed = readJson<string[]>(REMOVED_FILE);

// The collector asks about everyone with a plugin, but not everyone gets a page. One that has had
// a page keeps it, because its address must keep working, unless its maker wants it gone.
const previous: Partial<MakersFile> = fs.existsSync(OUTPUT_FILE) ? readJson(OUTPUT_FILE) : {};
const {
	repos,
	accounts: collected,
	commits,
	members,
	pages: earlier
} = withoutRemoved(removed, {
	repos: allRepos,
	accounts: saved,
	commits: allCommits,
	members: allMembers,
	pages: previous.pages ?? Object.keys(previous.accounts ?? {})
});
const people = sharedWork(commits, repos);
const pages = pagesFor(repos, { accounts: collected, people }, earlier);

// Whoever lost their page because their plugins moved to another account. Their address leads to
// one of those plugins, or to its maker. The older lists still say whose they were.
const moved = Object.fromEntries(
	Object.entries(previous.moved ?? {}).filter(
		([login]) => !pages.includes(login) && !removed.some((name) => name.toLowerCase() === login)
	)
);
const lost = new Set(earlier.filter((login) => !pages.includes(login)));
for (const list of lists.slice(-60).reverse()) {
	if (!lost.size) break;
	for (const { id, repo } of readJson<Array<{ id: string; repo: string }>>(join(METADATA_DIR, list))) {
		const login = ownerOf(repo);
		if (lost.has(login) && repos.has(id)) {
			moved[login] = id;
			lost.delete(login);
		}
	}
}
if (lost.size) console.warn(`::warning::Makers without a page, and nowhere to send visitors: ${[...lost].join(', ')}`);

// Only what the pages use
const accounts: MakersFile['accounts'] = {};
for (const page of pages) {
	if (!collected[page]) continue;
	const { login, type, checkedAt, status, publicRepos, repos, unlisted } = collected[page];
	accounts[page] = { login, type, checkedAt, status, publicRepos, repos, unlisted: unlisted?.filter(isPresentable) };
}

const lines = (entries: Record<string, unknown>) =>
	Object.entries(entries)
		.sort(([a], [b]) => (a < b ? -1 : 1))
		.map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`)
		.join(',\n');

fs.writeFileSync(
	OUTPUT_FILE,
	`{"pages":${JSON.stringify(pages)},\n"people":{\n${lines(people)}\n},\n"members":{\n${lines(members)}\n},\n"accounts":{\n${lines(accounts)}\n},\n"moved":{\n${lines(moved)}\n}}\n`
);
console.log(
	`Makers written: ${pages.length} pages, ${Object.keys(accounts).length} accounts, ${Object.keys(people).length} plugins with several makers`
);
