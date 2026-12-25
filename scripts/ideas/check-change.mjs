// Decides whether a change that came from an idea on GitHub may go to review and release without a
// person. It reads only the change, never the idea, and no agent's opinion counts here.
//
//   node scripts/ideas/check-change.mjs [BASE]     compares HEAD with BASE (origin/main)
//
// Run the copy on main, never one from the change being judged. This is a filter, not a wall: code
// can be written to slip past a search for words, so the site it runs in must hold no secrets.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const MAX_FILES = 15;
export const MAX_ADDED_LINES = 600;

/** What an idea may change. Everything else, such as checks, rules, data and packages, needs a person. */
const OPEN = [
	/^src\/routes\/.+\.(svelte|ts)$/,
	/^src\/lib\/.+\.(svelte|ts|css)$/,
	/^tests\/.+\.spec\.ts$/
];

/** Parts of the folders above that still need a person. */
const CLOSED = [
	/^src\/routes\/(api|privacy|how-we-make-this)\//,
	/^src\/lib\/(server|requests|data)\//,
	/^src\/lib\/utils\/observatory-data-processing\//
];

/** @type {[RegExp, string][]} */
const RISKY = [
	[/\benv\b/, 'reads settings'],
	[/\bprocess\b|\bglobalThis\b/, 'reaches outside its page'],
	[/\bnode:|\bchild_process\b|\brequire\s*\(/, 'uses the server'],
	[/\beval\b|\bFunction\s*\(|\bimport\s*\(|\bconstructor\b/, 'can run code it makes itself'],
	[/\{@html\b|\binnerHTML\b/, 'writes raw HTML'],
	[/\bdocument\s*\.\s*cookie\b/, 'uses cookies'],
	[/\$lib\/server\b/, "uses the server's private code"],
	// Ways to show a reader something other than what runs
	[/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/, 'holds invisible characters'],
	[/\\u\{?[0-9a-f]|\\x[0-9a-f]{2}|\b(?:atob|fromCharCode|fromCodePoint)\b/i, 'spells text in code'],
	[/[^\s"'`]{200,}/, 'holds a long block that nobody can read']
];

/** Addresses a small change may link to without anyone looking */
const KNOWN_HOSTS = new Set([
	'observatory.md',
	'github.com',
	'obsidian.md',
	'help.obsidian.md',
	'forum.obsidian.md'
]);

/** @param {{ path: string, added: string[] }[]} files */
export function reasonsToStop(files) {
	const reasons = [];
	if (!files.length) reasons.push('Nothing changed');
	if (files.length > MAX_FILES) reasons.push(`${files.length} files, over ${MAX_FILES}`);
	const lines = files.reduce((sum, { added }) => sum + added.length, 0);
	if (lines > MAX_ADDED_LINES) reasons.push(`${lines} new lines, over ${MAX_ADDED_LINES}`);
	for (const { path, added } of files) {
		if (!OPEN.some((rule) => rule.test(path)) || CLOSED.some((rule) => rule.test(path))) {
			reasons.push(`${path}: not something an idea may change`);
		}
		const text = added.join('\n');
		for (const [rule, why] of RISKY) if (rule.test(text)) reasons.push(`${path}: ${why}`);
		for (const [, host] of text.matchAll(/\/\/((?:[a-z0-9-]+\.)+[a-z]{2,})/gi)) {
			if (!KNOWN_HOSTS.has(host.toLowerCase())) reasons.push(`${path}: new outside address, ${host}`);
		}
	}
	return [...new Set(reasons)];
}

/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

/** @param {string} base */
function changedFiles(base) {
	const range = `${base}...HEAD`;
	// Without renames, so that moving a protected file away shows its old address too
	const raw = git('diff', '--raw', '--no-renames', '--no-abbrev', '-z', range).split('\0');
	const files = [];
	for (let i = 0; i + 1 < raw.length; i += 2) {
		const [, mode, , , status] = raw[i].split(' ');
		const path = raw[i + 1];
		// A deleted page or test, a link to another file, or a program is never a small improvement
		const isPlain = mode === '100644' && status !== 'D';
		const options = ['--no-renames', '--no-ext-diff', '--no-textconv', '--text', '-U0'];
		const diff = git('diff', ...options, range, '--', `:(literal)${path}`);
		const added = diff
			.slice(diff.indexOf('\n@@'))
			.split('\n')
			.filter((line) => line.startsWith('+'))
			.map((line) => line.slice(1));
		files.push({ path: isPlain ? path : `${path} (deleted or special)`, added });
	}
	return files;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const reasons = reasonsToStop(changedFiles(process.argv[2] ?? 'origin/main'));
	console.log(reasons.length ? `Needs a person:\n${reasons.join('\n')}` : 'May go to review');
	process.exitCode = reasons.length ? 1 : 0;
}
