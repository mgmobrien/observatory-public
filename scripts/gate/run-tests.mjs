// Runs one share of the browser tests, so that several machines can test at the same time.
//
// Usage: node scripts/gate/run-tests.mjs <group>/<groups>     1/1 runs all of them
//
// Every spec is in exactly one group, new ones too. The seconds below only even out the groups.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

/** Only take screenshots for a person to compare */
const LEFT_OUT = ['diagnostic.spec.ts', 'visual-regression.spec.ts'];
/** Go last and alone, because they read what every search on the site saves */
const ALONE = ['searches.spec.ts'];

/** How long the slower specs took on GitHub on December 24, 2026. Others count as DEFAULT. */
const SECONDS = {
	pointing: 97,
	navigation: 79,
	share: 77,
	guides: 67,
	backdrop: 65,
	privacy: 62,
	'plugin-sky': 50,
	search: 38,
	functional: 38,
	'data-integrity': 28,
	'this-week': 25,
	answers: 28,
	charts: 15
};
const DEFAULT = 8;

const [group, groups] = (process.argv[2] ?? '').split('/').map(Number);
if (!(group >= 1 && group <= groups)) throw new Error('Name a group, such as 1/4');

const specs = fs.readdirSync('tests').filter((file) => file.endsWith('.spec.ts') && !LEFT_OUT.includes(file));
const secondsOf = (file) => SECONDS[file.slice(0, -'.spec.ts'.length)] ?? DEFAULT;

// The longest first, each to the group with the least to do so far
const shares = Array.from({ length: groups }, () => ({ files: [], seconds: 0 }));
for (const file of specs.sort((a, b) => secondsOf(b) - secondsOf(a) || a.localeCompare(b))) {
	const least = shares.reduce((a, b) => (b.seconds < a.seconds ? b : a));
	least.files.push(file);
	least.seconds += secondsOf(file);
}

const { files } = shares[group - 1];
const run = (names, workers) => {
	if (!names.length) return true;
	const paths = names.map((name) => `tests/${name}`);
	const args = ['playwright', 'test', '--trace', 'off', '--workers', String(workers), ...paths];
	console.log(`npx ${args.join(' ')}`);
	return spawnSync('npx', args, { stdio: 'inherit' }).status === 0;
};
// Both run even when the first fails
const together = run(files.filter((file) => !ALONE.includes(file)), 2);
const alone = run(files.filter((file) => ALONE.includes(file)), 1);
process.exitCode = together && alone ? 0 : 1;
