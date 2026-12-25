// Runs the collection of GitHub release counts on a computer, and saves to a folder:
//   GITHUB_TOKEN=... npx tsx scripts/release-counts/run-local.ts <folder> [--limit=N] [--minutes=N] [--reserve=N]
import { collect } from '../../keeper/lib/release-counts/collect';
import seed from '../../keeper/lib/release-counts/seed.json';
import { FolderStore } from '../../keeper/lib/release-counts/store';

const [folder, ...flags] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
if (!folder || !token) throw new Error('Needs a folder and GITHUB_TOKEN');
const options = Object.fromEntries(
	flags
		.map((flag) => flag.replace(/^--/, '').split('='))
		.map(([key, value]) => [key, Number(value)])
);
const result = await collect({
	store: new FolderStore(folder),
	token,
	seed: seed.repos,
	hints: seed.hints,
	...options
});
process.exitCode = result.complete ? 0 : 2;
