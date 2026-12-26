// Finds out how often GitHub changes the download counts it gives out. Reads the newest releases of
// a hundred plugins once a minute and writes down every change. Prints totals, saves nothing else.
//   node scripts/live-test/watch.mjs <minutes>
import fs from 'node:fs';

const minutes = Number(process.argv[2]);
const repos = JSON.parse(fs.readFileSync('scripts/live-test/repositories.json', 'utf8'));
const headers = { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'user-agent': 'download-count-test' };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const FILES = ['main.js', 'manifest.json', 'styles.css'];

const BATCH = 20;
const queryFor = (batch) => `{rateLimit{cost remaining} ${batch
	.map(([, repo], i) => {
		const [owner, name] = repo.split('/');
		return `r${i}:repository(owner:${JSON.stringify(owner)},name:${JSON.stringify(name)}){releases(first:3,orderBy:{field:CREATED_AT,direction:DESC}){nodes{tagName releaseAssets(first:12){nodes{name downloadCount}}}}}`;
	})
	.join(' ')}}`;

/** Every file's count by plugin, version and name, as GitHub's query interface gives it */
async function readBatch(batch) {
	const response = await fetch('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query: queryFor(batch) }) });
	const { data, errors } = await response.json();
	if (!data) throw new Error(JSON.stringify(errors ?? response.status).slice(0, 300));
	const counts = {};
	let missing = 0;
	batch.forEach(([id], i) => {
		for (const release of data[`r${i}`]?.releases?.nodes ?? [null]) {
			if (!release?.releaseAssets) missing++;
			for (const file of release?.releaseAssets?.nodes ?? []) {
				if (!file) missing++;
				else if (FILES.includes(file.name)) counts[`${id} ${release.tagName} ${file.name}`] = file.downloadCount;
			}
		}
	});
	return { counts, missing, error: errors?.[0]?.message, limit: data.rateLimit };
}
async function readAll() {
	const batches = [];
	for (let i = 0; i < repos.length; i += BATCH) batches.push(repos.slice(i, i + BATCH));
	const answers = await Promise.all(batches.map(readBatch));
	return {
		counts: Object.assign({}, ...answers.map(({ counts }) => counts)),
		limit: { ...answers.at(-1).limit, missing: answers.reduce((sum, { missing }) => sum + missing, 0), error: answers.find(({ error }) => error)?.error },
	};
}
/** The same for a few plugins from the other interface, which could be kept in a cache for another time */
async function readRest([id, repo]) {
	const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers });
	const release = await response.json();
	return Object.fromEntries(
		(release.assets ?? []).filter(({ name }) => FILES.includes(name)).map(({ name, download_count }) => [`REST ${id} ${release.tag_name} ${name}`, download_count])
	);
}

const log = [];
let last = null;
const end = Date.now() + minutes * 60_000;
for (let round = 0; Date.now() < end; round++) {
	const began = Date.now();
	try {
		const [{ counts, limit }, ...rest] = await Promise.all([readAll(), ...repos.slice(0, 3).map(readRest)]);
		const now = Object.assign(counts, ...rest);
		const changes = last ? Object.keys(now).filter((key) => key in last && now[key] !== last[key]).map((key) => [key, now[key] - last[key], now[key]]) : [];
		const row = { at: new Date(began).toISOString(), files: Object.keys(now).length, limit, changes };
		log.push(row);
		console.log(JSON.stringify(row));
		last = { ...last, ...now };
	} catch (error) {
		console.log(new Date().toISOString(), 'failed:', String(error).slice(0, 300));
	}
	await wait(Math.max(0, 60_000 - (Date.now() - began)));
}
fs.writeFileSync('live-test.json', JSON.stringify(log));
