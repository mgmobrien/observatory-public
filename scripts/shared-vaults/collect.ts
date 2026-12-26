/**
 * Reads which plugins the shared vaults turn on, from the vaults themselves. Runs every night: new
 * vaults are read at once and the others about once a week. A vault that can't be read keeps what
 * we have. It only fetches lists of files and two or three small ones, and never runs anything.
 *
 * Usage: npx tsx scripts/shared-vaults/collect.ts [id …]
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { isGone, PLUGIN_ID, UNSEEN, type VaultEntry, type VaultFound } from '../../src/lib/shared-vaults';
import { FOUND_FILE, readEntries, readFound } from './read';

const AT_ONCE = 8;
const DAYS_BETWEEN = 6;
const MOST_A_NIGHT = 250;
const MAX_PLUGINS = 400;
const MAX_FOLDERS = 14;
const LIST = '.obsidian/community-plugins.json';
/** Parts of a repository that aren't notes */
const NOT_NOTES = new Set(['scripts', 'img', 'node_modules', 'docs']);

const run = promisify(execFile);
const today = new Date().toISOString().slice(0, 10);

class Missing extends Error {}

async function git(folder: string, ...args: string[]): Promise<string> {
	const { stdout } = await run('git', ['-C', folder, '-c', 'core.quotepath=off', ...args], {
		timeout: 60_000,
		maxBuffer: 100_000_000,
		env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' }
	});
	return stdout;
}

/** Stars and license, which only GitHub's own interface knows. Without an answer the old ones stay. */
async function askGitHub(repo: string): Promise<Pick<VaultFound, 'stars' | 'license'>> {
	const token = process.env.GITHUB_TOKEN;
	try {
		const response = await fetch(`https://api.github.com/repos/${repo}`, {
			headers: token ? { authorization: `Bearer ${token}` } : {},
			signal: AbortSignal.timeout(15_000)
		});
		if (!response.ok) return {};
		const { stargazers_count: stars, license } = await response.json();
		return { stars, license: license?.spdx_id === 'NOASSERTION' ? 'Own terms' : license?.spdx_id };
	} catch {
		return {};
	}
}

async function readVault({ repo, path }: VaultEntry): Promise<Omit<VaultFound, 'checked'>> {
	const folder = fs.mkdtempSync(join(os.tmpdir(), 'vault-'));
	try {
		await git(folder, 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', `https://github.com/${repo}`, '.').catch(
			(error) => {
				// GitHub asks for a password when a repository is private or not there
				if (/could not read Username|not found|Authentication failed/i.test(error.stderr ?? '')) throw new Missing('is not there');
				throw error;
			}
		);
		const files = (await git(folder, 'ls-tree', '-r', '-z', '--name-only', 'HEAD')).split('\0').filter(Boolean);
		const lists = files
			.filter((file) => file === LIST || file.endsWith(`/${LIST}`))
			.sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
		const list = path === undefined ? lists[0] : lists.find((file) => file === path + LIST);
		if (!list) throw new Missing('has no list of plugins');
		const vault = list.slice(0, -LIST.length);
		const listed: unknown = JSON.parse((await git(folder, 'show', `HEAD:${list}`)).replace(/^\uFEFF/, ''));
		if (!Array.isArray(listed)) throw new Missing('has a list of plugins that is not a list');
		const plugins = [...new Set(listed)].filter((id): id is string => typeof id === 'string' && PLUGIN_ID.test(id));
		const folders = new Set<string>();
		for (const file of files) {
			const inside = file.startsWith(vault) ? file.slice(vault.length).split('/') : [];
			const name = inside[0]?.replace(UNSEEN, '').trim();
			if (inside.length > 1 && name && !name.startsWith('.') && !NOT_NOTES.has(name)) folders.add(name.slice(0, 80));
		}
		return {
			repo,
			path: vault,
			plugins: plugins.slice(0, MAX_PLUGINS),
			folders: [...folders].slice(0, MAX_FOLDERS),
			changed: (await git(folder, 'log', '-1', '--format=%cs')).trim(),
			...(await askGitHub(repo))
		};
	} finally {
		fs.rmSync(folder, { recursive: true, force: true });
	}
}

const entries = readEntries();
const { vaults: before, gone } = readFound();
const asked = process.argv.slice(2);
const age = (id: string) =>
	before[id]?.repo === entries[id].repo ? (Date.parse(today) - Date.parse(before[id].checked)) / 86_400_000 : Infinity;
const due = Object.keys(entries)
	.filter((id) => (asked.length ? asked.includes(id) : age(id) >= DAYS_BETWEEN || before[id]?.missing))
	.sort((a, b) => age(b) - age(a) || a.localeCompare(b))
	.slice(0, MOST_A_NIGHT);

const vaults: Record<string, VaultFound> = {};
for (const id of Object.keys(entries)) if (before[id]?.repo === entries[id].repo) vaults[id] = before[id];

let read = 0;
const waiting = [...due];
await Promise.all(
	Array.from({ length: AT_ONCE }, async () => {
		for (let id = waiting.shift(); id; id = waiting.shift()) {
			const old = vaults[id];
			try {
				const now = await readVault(entries[id]);
				vaults[id] = {
					...now,
					stars: now.stars ?? old?.stars,
					license: now.license ?? old?.license,
					checked: today
				};
				read++;
			} catch (error) {
				console.log(`::warning::${id} (${entries[id].repo}) ${error instanceof Missing ? error.message : `could not be read: ${(error as Error).message.split('\n')[0]}`}`);
				if (old && error instanceof Missing) vaults[id] = { ...old, checked: today, missing: old.missing ?? today };
			}
		}
	})
);

const sorted = Object.keys(vaults).sort();
const shown = new Set(sorted.filter((id) => !isGone(vaults[id])));
// Every address that worked keeps leading somewhere
const left = [...new Set([...gone, ...Object.keys(before)])].filter((id) => !shown.has(id)).sort();
fs.writeFileSync(
	FOUND_FILE,
	`{"gone":${JSON.stringify(left)},"vaults":{${sorted.map((id) => `\n${JSON.stringify(id)}:${JSON.stringify(vaults[id])}`).join(',')}\n}}\n`
);
console.log(`Read ${read} of ${due.length} shared vaults, ${shown.size} in all`);
