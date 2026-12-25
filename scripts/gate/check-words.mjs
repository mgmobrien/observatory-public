// Looks for things that don't belong in a repository that anyone can read: passwords, private
// links, ids and addresses, and mentions of who asked for what. Exits 1 if it finds any.
//
//   node scripts/gate/check-words.mjs [BASE]     every file, and what changed since BASE (origin/main)
//
// What changed means the messages and authors of the commits, and the branch's name. For a pull
// request, set PR_TITLE and PR_BODY too. It knows only the usual cases, so read your words as well.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

/** Anywhere, also in what others wrote */
const SECRETS =
	/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-ant-[\w-]{20,}|\bsk-(?:proj-)?[A-Za-z0-9]{32,}|vercel_blob_rw_\w+|\bvc[a-z]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[baprs]-[\w-]{10,}|BEGIN [A-Z ]*PRIVATE KEY|eyJ[\w-]{20,}\.eyJ[\w-]{20,}|integrations\/deploy\/|hooks\.slack\.com\/services\/|discord(?:app)?\.com\/api\/webhooks\/\d/;

/** In our own words only. Plugins, their makers and the people we quote can have any name. */
const OURS = [
	[/\bMatt(?:'s)?\b/, 'names who asked. Give the reason instead'],
	[/claude\.ai\/(?:code|chat|share|artifact|project)\/\w|chatgpt\.com\/(?:c|share|codex)\b|\b(?:session|cmsg|chan|trig)_\w{12,}/, 'is a link or an id of a session with an assistant'],
	[/\bprj_\w{10,}|\bstore_\w{10,}|\bteam_[A-Za-z0-9]{16,}/, 'is an id of our hosting'],
	[/\/Users\/[a-z]|\/mnt\/(?:project|user-data)|\/home\/user\b/, "is a place on someone's computer"],
	[/docs\/(?:decisions|design-review|ideas-on-github|north-star|principles|roadmap|theory-of-success)\.md/, 'is a private document']
];
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi;
const FINE_EMAIL = /@(?:users\.noreply\.github\.com|system3\.md|(?:[\w-]+\.)*example\.(?:com|org))$|^(?:noreply|git)@/i;

/** Files with words from outside, or with codes that aren't words */
const isData = (file) => /^(?:static\/|src\/lib\/data\/|scripts\/gate\/addresses\.txt$|keeper\/lib\/release-counts\/seed\.json$)|package-lock\.json$/.test(file);
const ITSELF = 'scripts/gate/check-words.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 28 });
const problems = [];

/** @param {string} where @param {string} text @param {boolean} own */
function look(where, text, own) {
	const secret = SECRETS.test(text);
	const lines = secret || own ? text.split('\n') : [];
	lines.forEach((line, i) => {
		const at = `${where}:${i + 1}`;
		// Never print what may be a password
		if (SECRETS.test(line)) problems.push(`${at} has something like a password`);
		if (!own) return;
		for (const [rule, why] of OURS) {
			const found = line.match(rule)?.[0];
			if (found) problems.push(`${at} "${found}" ${why}`);
		}
		for (const [email] of line.matchAll(EMAIL)) {
			if (!FINE_EMAIL.test(email)) problems.push(`${at} has an email address`);
		}
	});
}

for (const file of git('ls-files', '-z').split('\0').filter(Boolean)) {
	look(file, file, !isData(file));
	if (file === ITSELF || !fs.lstatSync(file).isFile()) continue;
	const content = fs.readFileSync(file);
	if (!content.subarray(0, 8000).includes(0)) look(file, content.toString('utf8'), !isData(file));
}

const base = process.argv[2] ?? 'origin/main';
for (const commit of git('log', '--format=%H', `${base}..HEAD`).split('\n').filter(Boolean)) {
	look(`the message of commit ${commit.slice(0, 8)}`, git('log', '-1', '--format=%B%n%ae%n%ce', commit), true);
}
look('the name of the branch', process.env.PR_BRANCH ?? git('branch', '--show-current'), true);
look("the pull request's title", process.env.PR_TITLE ?? '', true);
look("the pull request's text", process.env.PR_BODY ?? '', true);

if (problems.length) {
	console.error(`Leave these out. See "Everything here can be read by anyone" in docs/operations.md.`);
	console.error(problems.slice(0, 100).map((problem) => `- ${problem}`).join('\n'));
	process.exitCode = 1;
} else {
	console.log("Nothing found that shouldn't be public");
}
