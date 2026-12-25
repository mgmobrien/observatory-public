// Compares freshly processed data with the last committed version and exits 1
// if it looks broken, so a bad nightly run never reaches the live site.
//
// Usage: node scripts/gate/check-data.mjs   (run before committing new data)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const DIR = 'static/observatory';
const LIST_DIR = 'src/lib/data/observatory-raw/obsidian-plugins-metadata';
const CLASSIFICATIONS = `${DIR}/plugin-classifications.json`;
const PROFILES_DIR = 'src/lib/data/plugin-profiles';
const BLOCK_LIST = 'src/lib/data/blocked-plugins.json';
// Made by the build, where a blocked plugin has a file that holds its notice
const GENERATED = /\/(plugins|plugin-lookup)\//;

const ownDescription = (id) => {
	const file = `${PROFILES_DIR}/${id}.json`;
	return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).description : undefined;
};
const MAX_DATA_AGE_DAYS = 2;
const MIN_SHARE_OF_BEFORE = 0.98; // plugins and total downloads
const MIN_SHARE_OF_FILE_SIZE = 0.5;
const MAX_FILE_MB = 95; // GitHub rejects files over 100 MB

const git = (...args) => execFileSync('git', args, { maxBuffer: 1024 ** 3 }).toString();
const problems = [];
const expect = (ok, problem) => ok || problems.push(problem);

const onDisk = fs
	.readdirSync(DIR, { recursive: true })
	.filter((name) => name.endsWith('.json'))
	.map((name) => `${DIR}/${name}`);
for (const name of ['plugin-directory', 'category-metrics', 'top-plugins']) {
	expect(onDisk.includes(`${DIR}/${name}.json`), `${name}.json is missing`);
}

const sizeBefore = new Map(
	git('ls-tree', '-r', '-l', 'HEAD', '--', DIR)
		.split('\n')
		.map((line) => line.match(/^\S+ \S+ \S+\s+(\d+)\t(.+)$/))
		.filter(Boolean)
		.map(([, size, file]) => [file, Number(size)])
);
for (const file of onDisk) {
	try {
		JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch (error) {
		problems.push(`${file} cannot be read: ${error.message}`);
		continue;
	}
	// This one empties whenever its plugins are classified
	const mayShrink = file.endsWith('/uncategorized-plugins.json');
	const before = mayShrink ? 0 : sizeBefore.get(file) ?? 0;
	const now = fs.statSync(file).size;
	expect(now >= before * MIN_SHARE_OF_FILE_SIZE, `${file} shrank from ${before} to ${now} bytes`);
	expect(now < MAX_FILE_MB * 1024 ** 2, `${file} is over ${MAX_FILE_MB} MB`);
}

if (!problems.length) {
	const summarize = (read) => {
		const plugins = JSON.parse(read(`${DIR}/plugin-directory.json`)).plugins;
		return {
			plugins: plugins.length,
			downloads: plugins.reduce((sum, p) => sum + (p.downloads || 0), 0),
			categories: JSON.parse(read(`${DIR}/category-metrics.json`)).categories.length
		};
	};
	const before = summarize((file) => git('show', `HEAD:${file}`));
	const after = summarize((file) => fs.readFileSync(file, 'utf8'));
	for (const key of ['plugins', 'downloads']) {
		expect(
			after[key] >= before[key] * MIN_SHARE_OF_BEFORE,
			`${key} fell from ${before[key]} to ${after[key]}`
		);
	}
	expect(
		after.categories >= before.categories,
		`categories fell from ${before.categories} to ${after.categories}`
	);

	// "lastUpdated" only says when processing ran. The newest download count
	// shows whether collection actually brought in new data.
	const newest = JSON.parse(fs.readFileSync(`${DIR}/top-plugins.json`, 'utf8'))
		.plugins.flatMap((p) => p.data.at(-1)?.date ?? [])
		.sort()
		.at(-1);
	const age = Math.floor((Date.now() - Date.parse(newest)) / 86_400_000);
	expect(age <= MAX_DATA_AGE_DAYS, `the newest download counts are from ${newest}`);

	// Authors change names and descriptions, and a copy that is never refreshed looks fine
	const listFile = fs.readdirSync(LIST_DIR).filter((name) => name.endsWith('.json')).sort().at(-1);
	const listDate = listFile.slice('metadata-'.length, -'.json'.length);
	const listAge = Math.floor((Date.now() - Date.parse(listDate)) / 86_400_000);
	expect(listAge <= MAX_DATA_AGE_DAYS, `the newest copy of Obsidian's plugin list is from ${listDate}`);
	const listed = new Map(
		JSON.parse(fs.readFileSync(`${LIST_DIR}/${listFile}`, 'utf8')).map((p) => [p.id, p])
	);
	const classified = JSON.parse(fs.readFileSync(CLASSIFICATIONS, 'utf8'));
	const { plugins } = JSON.parse(fs.readFileSync(`${DIR}/plugin-directory.json`, 'utf8'));
	const outdated = plugins.filter(({ id, name, description }) => {
		const now = listed.get(id);
		return (
			name !== now.name ||
			// Our own words where we have written the plugin up. Until the next data update after a
			// write-up is added, the file still has the maker's.
			(description !== ownDescription(id) &&
				(description !== classified[id].description ||
					// The maker's words are Obsidian's text without its review notice
					!(now.description ?? '').includes(description)))
		);
	});
	expect(
		!outdated.length,
		`${outdated.length} plugins have an old name or description, such as ${outdated[0]?.id}`
	);
	// Obsidian moved its review notice once before, so look for it in any place and wording
	const noticed = Object.entries(classified).filter(([, { description }]) =>
		/\breviewed by (the )?Obsidian\b/i.test(description)
	);
	expect(
		!noticed.length,
		`${noticed.length} descriptions hold Obsidian's review notice, such as ${noticed[0]?.[0]}`
	);
	console.log(`Before: ${JSON.stringify(before)}\nAfter:  ${JSON.stringify(after)}\nNewest: ${newest}`);
}

// The collected data keeps blocked plugins, so a script that forgets to filter would bring them back
const { plugins: blocked } = JSON.parse(fs.readFileSync(BLOCK_LIST, 'utf8'));
const { plugins: withFacts } = JSON.parse(
	fs.readFileSync('static/observatory/blocked-plugins.json', 'utf8')
);
for (const id of Object.keys(withFacts)) {
	if (!blocked[id]) {
		console.log(`::warning::${id} comes from a blocked repository. Add it to ${BLOCK_LIST}.`);
		blocked[id] = {};
	}
}
for (const file of onDisk.filter((name) => !name.endsWith('/blocked-plugins.json') && !GENERATED.test(name))) {
	const text = fs.readFileSync(file, 'utf8');
	for (const id of Object.keys(blocked)) {
		expect(!text.includes(`"${id}"`), `${file} holds ${id}, which is on the block list`);
	}
}

// Badges in other people's READMEs link to these results
const AWARDS = 'src/lib/data/observatory-derived/awards';
for (const file of git('ls-tree', '-r', '--name-only', 'HEAD', '--', `${AWARDS}/`).split('\n').filter(Boolean)) {
	const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === git('show', `HEAD:${file}`);
	expect(same, `${file} changed, but a month's awards are saved once and stay as they are`);
}

for (const problem of problems) console.log(`::error::Data check: ${problem}`);
if (!problems.length) console.log('Data check passed.');
process.exitCode = problems.length ? 1 : 0;
