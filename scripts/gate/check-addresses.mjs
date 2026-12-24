// Checks that existing addresses still work: each must load or redirect to a
// page that loads. Exits 1 if any does not.
//
// "Existing" means everything in addresses.txt (the site before the rebuild)
// plus everything in the live sitemap. All main and category pages are
// requested, and so is every address the new sitemap no longer lists. Plugin
// pages it still lists are sampled, unless --all is given. On the live site so
// are maker pages: the check before a release has already opened each of them,
// and opening them all again after it looks like an attack to Vercel.
//
// Plugins that Obsidian removes keep their pages, so no address may go.
//
// Usage: node scripts/gate/check-addresses.mjs <base URL> [--all] [--sample 300] [--retry]
import fs from 'node:fs';

const LIVE = 'https://observatory.md';
const CONCURRENCY = 8;
const EXTRAS = [
	'/robots.txt',
	'/sitemap.xml',
	'/og/plugin/dataview.png',
	'/og/category/ai-assistance.png'
];

const args = process.argv.slice(2);
const option = (name, fallback) => {
	const i = args.indexOf(`--${name}`);
	return i > -1 ? args[i + 1] : fallback;
};
const base = args[0].replace(/\/$/, '');
const all = args.includes('--all');
const sampleSize = Number(option('sample', '300'));

const get = async (url) => {
	for (let attempt = 1; ; attempt++) {
		try {
			const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
			const body = await res.text();
			if (res.status >= 500 && attempt < 3) throw new Error(`HTTP ${res.status}`);
			return { status: res.status, body };
		} catch (error) {
			if (attempt >= 3) return { status: error.cause?.code ?? error.message, body: '' };
			await new Promise((r) => setTimeout(r, 2_000));
		}
	}
};

const sitemap = async (origin) => {
	const { status, body } = await get(`${origin}/sitemap.xml`);
	const paths = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
	if (status !== 200 || !paths.length) throw new Error(`${origin}/sitemap.xml: ${status}, ${paths.length} pages`);
	return paths;
};

const recorded = fs
	.readFileSync(new URL('addresses.txt', import.meta.url), 'utf8')
	.trim()
	.split('\n')
	.map((path) => new URL(path, LIVE).pathname);
const existing = [...new Set([...recorded, ...(await sitemap(LIVE)), ...EXTRAS])];
const listed = new Set(await sitemap(base));

const sampledKinds = base === LIVE ? ['/plugins/', '/makers/'] : ['/plugins/'];
const canSample = (path) => listed.has(path) && sampledKinds.some((kind) => path.startsWith(kind));
const sampled = new Set(
	sampledKinds.flatMap((kind) =>
		existing
			.filter((path) => path.startsWith(kind) && listed.has(path))
			.map((path) => [Math.random(), path])
			.sort(([a], [b]) => a - b)
			.slice(0, sampleSize)
			.map(([, path]) => path)
	)
);
const queue = existing.filter((path) => all || !canSample(path) || sampled.has(path));
const total = queue.length;

const requestAll = async (paths) => {
	const failed = [];
	await Promise.all(
		Array.from({ length: CONCURRENCY }, async () => {
			for (let path; (path = paths.pop()); ) {
				const { status } = await get(base + path);
				if (status !== 200) failed.push({ path, status });
			}
		})
	);
	return failed;
};

// Just after a release, parts of Vercel can still answer from the old version,
// where a new page doesn't exist. --retry gives failures a second chance.
let failed = await requestAll(queue);
if (failed.length && args.includes('--retry')) {
	console.log(`Trying again in 30 seconds: ${failed.length} failed.`);
	await new Promise((r) => setTimeout(r, 30_000));
	failed = await requestAll(failed.map(({ path }) => path));
}
const broken = failed.map(({ path, status }) => `${path} returned ${status}`);

console.log(`Requested ${total} of ${existing.length} existing addresses on ${base}.`);
for (const problem of broken.slice(0, 50)) console.log(`::error::Broken address: ${problem}`);
console.log(broken.length ? `${broken.length} broken.` : 'None broken.');
process.exitCode = broken.length ? 1 : 0;
