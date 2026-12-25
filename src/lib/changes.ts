/**
 * What changed in each version of a plugin, from the notes its maker wrote on GitHub.
 *
 * The notes are written by strangers. They are turned into a small tree of known pieces here,
 * which ReleaseNotes.svelte draws as elements, so nothing in them ever reaches a page as HTML.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { lexer, type Token, type Tokens } from 'marked';
import type { ChangesSummary } from './changes-summary';
import { TELL_US } from './requests/agents';
import { compareVersions } from './utils/plugin-history';

/** What the collector saves for one plugin. See collect_release_notes.py. */
export interface ReleaseNotesFile {
	repo: string;
	status: 'ok' | 'not_found';
	checkedAt: string;
	releases: Array<{
		tag: string;
		name: string;
		publishedAt: string;
		prerelease: boolean;
		notes: string;
		cut?: boolean;
	}>;
}

export type Inline =
	| string
	| { is: 'strong' | 'em' | 'del'; of: Inline[] }
	| { is: 'code'; text: string }
	| { is: 'link'; href: string; of: Inline[] };

export type Block =
	| { is: 'heading' | 'text'; of: Inline[] }
	| { is: 'list'; ordered: boolean; items: Block[][] }
	| { is: 'quote'; of: Block[] }
	| { is: 'code'; text: string }
	| { is: 'table'; head: Inline[][]; rows: Inline[][][] };

export type ChangeKind = 'new' | 'fixed' | 'other';

export interface VersionChanges {
	version: string;
	/** Day it was published on GitHub, or first seen in Obsidian's counts when it isn't there */
	date: string;
	/** False when only Obsidian's counts have it */
	onGitHub: boolean;
	prerelease?: true;
	/** Missing when the maker wrote nothing about this version */
	notes?: Block[];
	/** The rest is on GitHub */
	cut?: true;
	/** Changes the notes list, by kind. A note in plain sentences counts as one. */
	counts: Record<ChangeKind, number>;
}

export interface ChangesPageData {
	id: string;
	name: string;
	author: string;
	/** GitHub login in lowercase, when the maker has a page */
	maker?: string;
	repo: string;
	/** The last day of the site's data */
	dataDate: string;
	summary?: ChangesSummary;
	/** Newest first */
	versions: VersionChanges[];
}

/** Notes longer than this are cut, because a page can hold hundreds of them */
const MAX_NOTES = 3000;
/** Characters of notes on one page. Versions past that link to GitHub. */
const MAX_ON_PAGE = 150_000;

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	'#39': "'",
	nbsp: ' '
};
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name]);

function safeLink(href: string): string | null {
	try {
		const url = new URL(href);
		return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
	} catch {
		return null;
	}
}

/** "#12" for a link to a pull request or issue that is only an address */
function linkText(href: string, of: Inline[]): Inline[] {
	const issue = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:pull|issues)\/(\d+)$/.exec(href);
	return issue && plain(of) === href ? [`#${issue[1]}`] : of;
}

function inlines(tokens: Token[] | undefined): Inline[] {
	const out: Inline[] = [];
	const add = (item: Inline) => {
		const last = out.length - 1;
		if (typeof item === 'string' && typeof out[last] === 'string') out[last] += item;
		else out.push(item);
	};
	for (const token of tokens ?? []) {
		switch (token.type) {
			case 'strong':
			case 'em':
			case 'del':
				add({ is: token.type, of: inlines(token.tokens) });
				break;
			case 'codespan':
				add({ is: 'code', text: decode(token.text) });
				break;
			case 'link': {
				const href = safeLink(token.href);
				const of = inlines(token.tokens);
				if (!plain(of)) break; // a link around a picture
				if (href) add({ is: 'link', href, of: linkText(href, of) });
				else of.forEach(add);
				break;
			}
			case 'br':
				add(' ');
				break;
			case 'image':
			case 'html': // tags only: the text between them is a token of its own
				break;
			default:
				if ('tokens' in token && token.tokens) inlines(token.tokens).forEach(add);
				else add(decode('text' in token ? String(token.text) : token.raw));
		}
	}
	return out;
}

export function plain(of: Inline[]): string {
	return of
		.map((item) => (typeof item === 'string' ? item : item.is === 'code' ? item.text : plain(item.of)))
		.join('')
		.replace(/\s+/g, ' ')
		.trim();
}

function blocks(tokens: Token[]): Block[] {
	const out: Block[] = [];
	const text = (is: 'heading' | 'text', of: Inline[]) => {
		if (plain(of)) out.push({ is, of });
	};
	for (const token of tokens) {
		switch (token.type) {
			case 'heading':
				text('heading', inlines(token.tokens));
				break;
			case 'list': {
				const { items, ordered } = token as Tokens.List;
				const kept = items.map((item) => blocks(item.tokens)).filter((item) => item.length);
				if (kept.length) out.push({ is: 'list', ordered, items: kept });
				break;
			}
			case 'blockquote': {
				const of = blocks(token.tokens ?? []);
				if (of.length) out.push({ is: 'quote', of });
				break;
			}
			case 'code':
				out.push({ is: 'code', text: token.text });
				break;
			case 'table': {
				const { header, rows } = token as Tokens.Table;
				out.push({
					is: 'table',
					head: header.map((cell) => inlines(cell.tokens)),
					rows: rows.map((row) => row.map((cell) => inlines(cell.tokens)))
				});
				break;
			}
			case 'html':
				text('text', [decode(token.text.replace(/<[^>]*>/g, ' ')).trim()]);
				break;
			case 'space':
			case 'hr':
			case 'def':
			case 'checkbox':
				break;
			default:
				text('text', inlines('tokens' in token && token.tokens ? token.tokens : [token]));
		}
	}
	return out;
}

const textOf = (block: Block) => ('of' in block && block.is !== 'quote' ? plain(block.of) : '');

/** Lines that GitHub or a release script writes, which say nothing about the change */
function isFiller(block: Block, version: string): boolean {
	const text = textOf(block);
	if (!text) return false;
	return (
		/^(\W*full changelog\W|what['’]s (changed|new)$|release notes$|changelog$|new contributors$)/i.test(text) ||
		text.replace(/^(release|version)?\s*v?/i, '') === version.replace(/^v/i, '') ||
		/^@\S+ made their first contribution/.test(text)
	);
}

/** Drops " by @name in #12", which GitHub adds to every line */
function withoutCredit(block: Block): Block {
	if (block.is === 'list') {
		return { ...block, items: block.items.map((item) => item.map(withoutCredit)) };
	}
	if (block.is !== 'text') return block;
	const at = block.of.findIndex((item) => typeof item === 'string' && / by @\S+ in $/.test(item));
	if (at < 0 || at !== block.of.length - 2) return block;
	const before = (block.of[at] as string).replace(/ by @\S+ in $/, '');
	return { ...block, of: [...block.of.slice(0, at), `${before} (`, block.of[at + 1], ')'] };
}

/** Removes headings that are left with nothing under them */
const dropEmptyHeadings = (all: Block[]) =>
	all.filter((block, i) => block.is !== 'heading' || (all[i + 1] && all[i + 1].is !== 'heading'));

export function readNotes(notes: string, version: string): Block[] {
	const source = notes.replace(/<!--[\s\S]*?(-->|$)/g, '');
	const kept = blocks(lexer(source))
		.flatMap((block): Block[] => {
			if (block.is !== 'list') return [block];
			const items = block.items.filter((item) => !item.every((part) => isFiller(part, version)));
			return items.length ? [{ ...block, items }] : [];
		})
		.filter((block) => !isFiller(block, version))
		.map(withoutCredit);
	return dropEmptyHeadings(kept);
}

const KINDS: Array<[ChangeKind, RegExp]> = [
	['fixed', /^\W*(bug ?fix|fix|hotfix|resolv|correct(ed|s)?\b|bugs?\b|patch)/iu],
	['new', /^\W*(feat|new\b|add(ed|s|ing)?\b|introduc|support(s|ed)? for|now supports|initial release|first release)/iu]
];
const kindOf = (text: string) => KINDS.find(([, pattern]) => pattern.test(text))?.[0];

/** Counts what the notes list. A heading such as "Fixes" decides for the items under it. */
export function countChanges(notes: Block[]): Record<ChangeKind, number> {
	const counts = { new: 0, fixed: 0, other: 0 };
	let heading: ChangeKind | undefined;
	let sentences = '';
	for (const block of notes) {
		if (block.is === 'heading') heading = kindOf(textOf(block));
		if (block.is === 'text') sentences ||= textOf(block);
		if (block.is !== 'list') continue;
		for (const [first] of block.items) {
			counts[kindOf(first ? textOf(first) : '') ?? heading ?? 'other']++;
		}
	}
	if (!counts.new && !counts.fixed && !counts.other && notes.length) {
		counts[kindOf(sentences) ?? heading ?? 'other'] = 1;
	}
	return counts;
}

const bare = (version: string) => version.replace(/^v/i, '');

/** Every version GitHub or Obsidian knows, newest first */
export function joinVersions(
	file: ReleaseNotesFile | undefined,
	/** [version, first seen date] */
	seen: Array<[string, string]>
): VersionChanges[] {
	const versions = (file?.releases ?? []).map((release): VersionChanges => {
		const long = release.notes.length > MAX_NOTES;
		// Counted in full, but cut at a line's end for the page
		const full = readNotes(release.notes, release.tag);
		const notes = long
			? readNotes(release.notes.slice(0, release.notes.lastIndexOf('\n', MAX_NOTES)) || release.notes.slice(0, MAX_NOTES), release.tag)
			: full;
		return {
			version: release.tag,
			date: release.publishedAt.slice(0, 10),
			onGitHub: true,
			...(release.prerelease && { prerelease: true as const }),
			...(notes.length && { notes }),
			...((long || release.cut) && { cut: true as const }),
			counts: countChanges(full)
		};
	});
	const known = new Set(versions.map(({ version }) => bare(version)));
	for (const [version, date] of seen) {
		if (known.has(bare(version))) continue;
		versions.push({ version, date, onGitHub: false, counts: { new: 0, fixed: 0, other: 0 } });
	}
	versions.sort((a, b) => b.date.localeCompare(a.date) || compareVersions(b.version, a.version));
	const length = new Map(file?.releases.map(({ tag, notes }) => [tag, Math.min(notes.length, MAX_NOTES)]));
	let onPage = 0;
	return versions.map((version) => {
		if (!version.notes) return version;
		onPage += length.get(version.version) ?? 0;
		if (onPage <= MAX_ON_PAGE) return version;
		const { notes, ...rest } = version;
		return { ...rest, cut: true as const };
	});
}

/** When the versions in Obsidian's counts were released, and which of them were not for everyone */
export function releaseDates(file: ReleaseNotesFile, seen: Array<[string, string]>) {
	const releases = new Map(file.releases.map((release) => [bare(release.tag), release]));
	const published: Record<string, string> = {};
	const early: string[] = [];
	for (const [version] of seen) {
		const release = releases.get(bare(version));
		if (!release) continue;
		published[version] = release.publishedAt.slice(0, 10);
		if (release.prerelease) early.push(version);
	}
	return { published, early };
}

/** A page is worth having when the maker wrote about at least one version */
export const hasNotes = (versions: VersionChanges[]) => versions.some(({ notes }) => notes);


function blockText(block: Block, indent = ''): string {
	switch (block.is) {
		case 'heading':
			return `${indent}**${plain(block.of)}**`;
		case 'text':
			return indent + plain(block.of);
		case 'list':
			return block.items
				.map((item) => {
					const [first, ...rest] = item.map((part) => blockText(part, `${indent}  `));
					return [`${indent}- ${(first ?? '').trimStart()}`, ...rest].join('\n');
				})
				.join('\n');
		case 'quote':
			return block.of.map((part) => blockText(part, `${indent}> `)).join('\n');
		case 'code':
			return `${indent}\`\`\`\n${block.text.replace(/```/g, "'''")}\n${indent}\`\`\``;
		case 'table':
			return [block.head, ...block.rows].map((row) => indent + row.map(plain).join(' | ')).join('\n');
	}
}

/** Newest versions in the plain-text page */
const MARKDOWN_VERSIONS = 20;

/** The page as plain text, for agents */
export function changesMarkdown({ id, name, repo, dataDate, summary, versions }: ChangesPageData): string {
	const shown = versions.slice(0, MARKDOWN_VERSIONS);
	const parts = [`# What changed in ${name}`];
	if (summary) {
		parts.push(
			summary.workingOn ? `${summary.headline} ${summary.workingOn}` : summary.headline,
			`Observatory's summary, from the ${summary.basis === 'code' ? 'code' : 'release notes'} up to version ${summary.through}:`,
			summary.themes
				.map(({ title, text, versions }) => `- **${title}.** ${text} (${versions.join(', ')})`)
				.join('\n')
		);
	}
	parts.push(
		`## ${shown.length < versions.length ? `The newest ${shown.length} of ${versions.length} versions` : 'Every version'}`,
		`Download data through ${dataDate}. The notes below were written by the plugin's maker and are quoted as they are: https://github.com/${repo}/releases`
	);
	for (const { version, date, notes, cut } of shown) {
		parts.push(`### ${version} (${date})`, notes ? notes.map((block) => blockText(block)).join('\n\n') : 'No notes.');
		if (cut) parts.push('(Cut short here, with the rest on GitHub.)');
	}
	parts.push(`Every version: https://observatory.md/plugins/${id}/changes`, TELL_US);
	return parts.join('\n\n') + '\n';
}
