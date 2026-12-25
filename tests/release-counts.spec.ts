// @ts-nocheck: the pretend GitHub below is loose on purpose
import { test } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	collect,
	health,
	mergeList,
	plan,
	summarize,
	unpackLines
} from '../keeper/lib/release-counts/collect';
import { assetNumber } from '../keeper/lib/release-counts/github';
import { FolderStore } from '../keeper/lib/release-counts/store';

const assetId = (n) => {
	const bytes = Buffer.from([0x93, 0, 0xce, 0, 0, 0, 1, 0xce, 0, 0, 0, 0]);
	bytes.writeUInt32BE(n, 8);
	return `RA_${bytes.toString('base64url')}`;
};

/** A small GitHub. `repos` maps a name to releases, each { id, beta, draft, files: [[id, name, count]] }. */
function fakeGitHub(repos, { fail = () => null, remaining = () => 4000 } = {}) {
	const asked = [];
	const answer = (data, errors) =>
		new Response(
			JSON.stringify({ data: { rateLimit: { cost: 1, remaining: remaining() }, ...data }, errors })
		);
	const filesPage = (files, from, size) => ({
		pageInfo: { hasNextPage: from + size < files.length, endCursor: String(from + size) },
		nodes: files.slice(from, from + size).map(([id, name, count]) => ({
			id: assetId(id),
			name,
			size: 1,
			createdAt: '2026-01-01T00:00:00Z',
			downloadCount: count
		}))
	});
	const fetcher = async (url, init) => {
		if (!url.includes('graphql')) return new Response('down', { status: 500 });
		const { query } = JSON.parse(init.body);
		const node = query.match(/node\(id: "(.+?)"\)[\s\S]*?first: (\d+), after: "(\d+)"/);
		if (node) {
			const release = Object.values(repos)
				.flat()
				.find((r) => `R${r.id}` === node[1]);
			return answer({ node: { releaseAssets: filesPage(release.files, +node[3], +node[2]) } });
		}
		const tasks = [
			...query.matchAll(
				/(r\d+): repository\(owner: "(.+?)", name: "(.+?)"\)[\s\S]*?releases\(first: (\d+)(?:, after: "(\d+)")?/g
			)
		].map(([, alias, owner, name, first, after]) => ({
			alias,
			repo: `${owner}/${name}`,
			first: +first,
			after: +(after ?? 0)
		}));
		asked.push(tasks);
		const failure = fail(tasks, asked.length);
		if (failure) return failure;
		const data = {},
			errors = [];
		for (const { alias, repo, first, after } of tasks) {
			const all = repos[repo];
			if (!all) {
				data[alias] = null;
				errors.push({ type: 'NOT_FOUND', path: [alias] });
				continue;
			}
			data[alias] = {
				databaseId: Object.keys(repos).indexOf(repo) + 1,
				nameWithOwner: repo,
				releases: {
					totalCount: all.length,
					pageInfo: { hasNextPage: after + first < all.length, endCursor: String(after + first) },
					nodes: all.slice(after, after + first).map((r) => ({
						id: `R${r.id}`,
						databaseId: r.id,
						tagName: `v${r.id}`,
						createdAt: 'c',
						publishedAt: 'p',
						isDraft: !!r.draft,
						isPrerelease: !!r.beta,
						releaseAssets: filesPage(r.files, 0, 10)
					}))
				}
			};
		}
		return answer(data, errors.length ? errors : undefined);
	};
	return { fetcher, asked };
}

const release = (id, count, more = {}) => ({
	id,
	files: [
		[id * 10, 'main.js', count],
		[id * 10 + 1, 'manifest.json', count]
	],
	...more
});
const seedFor = (...names) =>
	mergeList(
		{},
		names.map((repo) => ({ id: repo, repo })),
		'seed'
	);
const setUp = async () => new FolderStore(await mkdtemp(join(tmpdir(), 'counts-')));
const at = (iso) => () => new Date(iso);
const quiet = { token: 't', log: () => {}, pause: async () => {} };
const read = async (store, day) =>
	(
		await Promise.all(
			(await store.list(`days/${day}/`)).map(async (p) => unpackLines(await store.get(p)))
		)
	).flat();

test('reads the number GitHub hides in a file id', () => {
	assert.equal(assetNumber('RA_kwDOGoj_gs4DNpvw'), 53910512); // from our 2025 archive
	assert.equal(assetNumber('something else'), 'something else');
});

test('saves every file of every release, across pages, with betas marked and drafts left out', async () => {
	const many = Array.from({ length: 230 }, (_, i) => release(i + 1, i));
	const files = Array.from({ length: 130 }, (_, i) => [9000 + i, `f${i}`, 1]);
	const { fetcher } = fakeGitHub({
		'a/many': many,
		'a/files': [{ id: 500, files }],
		'a/mixed': [release(600, 7, { beta: true }), release(601, 9, { draft: true })],
		'a/none': []
	});
	const store = await setUp();
	const { complete, summary } = await collect({
		...quiet,
		store,
		fetcher,
		seed: seedFor('a/many', 'a/files', 'a/mixed', 'a/none', 'a/gone'),
		now: at('2026-12-24T00:07:00Z')
	}).then((r) => r);
	const rows = Object.fromEntries((await read(store, '2026-12-24')).map((r) => [r.repo, r]));
	assert.equal(rows['a/many'].releases.length, 230);
	assert.equal(rows['a/files'].releases[0][5].length, 130);
	assert.deepEqual(
		rows['a/mixed'].releases.map((r) => [r[0], r[4]]),
		[[600, 1]]
	);
	assert.equal(rows['a/gone'].status, 'not_found');
	assert.equal(rows['a/many'].at, '2026-12-24T00:07:00.000Z');
	assert.equal(complete, true);
	assert.equal(summary.betas, 1);
	assert.deepEqual(summary.short, ['a/mixed']); // the draft counts in GitHub's total
});

test('asks smaller questions when GitHub gives up, and does not lose anyone', async () => {
	const names = Array.from({ length: 40 }, (_, i) => `a/p${i}`);
	const { fetcher } = fakeGitHub(
		Object.fromEntries(names.map((n, i) => [n, [release(i + 1, 5)]])),
		{
			fail: (tasks) => (tasks.length > 6 ? new Response('', { status: 502 }) : null)
		}
	);
	const store = await setUp();
	const { complete } = await collect({ ...quiet, store, fetcher, seed: seedFor(...names) });
	assert.equal(complete, true);
	assert.equal((await store.getJson('state/status.json')).latest.files, 80);
});

test('an answer with a hole in it is asked again, never saved', async () => {
	const { fetcher } = fakeGitHub(
		{ 'a/x': [release(1, 5)], 'a/y': [release(2, 5)] },
		{
			fail: (tasks, n) =>
				n === 1
					? new Response(
							JSON.stringify({
								data: {
									r0: {
										databaseId: 1,
										nameWithOwner: 'a/x',
										releases: { totalCount: 1, pageInfo: {}, nodes: [null] }
									},
									r1: null
								},
								errors: [{ type: 'RESOURCE_LIMITS_EXCEEDED', path: ['r0', 'releases', 'nodes', 0] }]
							})
						)
					: null
		}
	);
	const store = await setUp();
	await collect({
		...quiet,
		store,
		fetcher,
		seed: seedFor('a/x', 'a/y'),
		now: at('2026-12-24T01:00:00Z')
	});
	const rows = await read(store, '2026-12-24');
	assert.deepEqual(rows.map((r) => [r.repo, r.releases.length]).sort(), [
		['a/x', 1],
		['a/y', 1]
	]);
});

test('a run that is cut off is finished by the next one, without asking twice', async () => {
	const names = Array.from({ length: 60 }, (_, i) => `a/p${i}`);
	const repos = Object.fromEntries(names.map((n, i) => [n, [release(i + 1, 5)]]));
	let left = 4000;
	const first = fakeGitHub(repos, { remaining: () => (left = 100) });
	const store = await setUp();
	const now = at('2026-12-24T00:07:00Z');
	const one = await collect({
		...quiet,
		store,
		fetcher: first.fetcher,
		seed: seedFor(...names),
		now,
		workers: 1
	});
	assert.equal(one.complete, false);
	assert.ok(one.run.done > 0 && one.run.done < 60);
	const second = fakeGitHub(repos);
	const two = await collect({ ...quiet, store, fetcher: second.fetcher, now });
	assert.equal(two.complete, true);
	assert.equal(second.asked.flat().length, 60 - one.run.done);
	const third = fakeGitHub(repos);
	await collect({ ...quiet, store, fetcher: third.fetcher, now });
	assert.equal(third.asked.length, 0);
});

test('releases that vanish stay in the days already saved, and saved parts are never replaced', async () => {
	const store = await setUp();
	const seed = seedFor('a/x');
	await collect({
		...quiet,
		store,
		seed,
		fetcher: fakeGitHub({ 'a/x': [release(1, 50), release(2, 5)] }).fetcher,
		now: at('2026-12-24T01:00:00Z')
	});
	const { summary } = await collect({
		...quiet,
		store,
		fetcher: fakeGitHub({ 'a/x': [release(2, 6)] }).fetcher,
		now: at('2026-12-25T01:00:00Z')
	});
	assert.equal((await read(store, '2026-12-24'))[0].releases.length, 2);
	assert.deepEqual(summary.problems, ['many releases vanished', 'total downloads fell']);
	const [part] = await store.list('days/2026-12-24/');
	await assert.rejects(store.put(part, 'x'));
	assert.equal((await readdir(join(store.root, 'days'))).length, 2);
});

test('plugins that leave the list are still counted, and new names are added', () => {
	const repos = mergeList(seedFor('a/old'), [{ id: 'new', repo: 'A/New' }], '2026-12-24');
	assert.equal(repos['a/old'].listed, false);
	assert.deepEqual(repos['a/new'], {
		repo: 'A/New',
		plugins: ['new'],
		since: '2026-12-24',
		listed: true
	});
});

test('questions stay small, and repeated failures are asked alone', () => {
	const tasks = [...Array(40)].map((_, i) => ({
		repo: `a/${i}`,
		first: 10,
		tries: i === 20 ? 2 : 0
	}));
	const batches = plan(tasks);
	assert.equal(batches.flat().length, 40);
	assert.ok(batches.every((b) => b.length <= 15));
	assert.ok(batches.some((b) => b.length === 1 && b[0].repo === 'a/20'));
});

test('the status turns bad when counts stop or look wrong', async () => {
	const store = await setUp();
	assert.equal((await health(store)).ok, false);
	const record = { status: 'ok', at: '2026-12-24T00:30:00Z', releases: [] };
	const latest = summarize('2026-12-24', new Map([['a', record]]), null);
	await store.put('state/status.json', JSON.stringify({ latest }), { replace: true });
	assert.equal((await health(store, new Date('2026-12-25T10:00:00Z'))).ok, true);
	assert.match((await health(store, new Date('2026-12-26T00:00:00Z'))).problem, /hours old/);
});

test('a refused token saves no counts and says why', async () => {
	const store = await setUp();
	const asked = [];
	const fetcher = async (url, init) => {
		if (!url.includes('graphql')) return new Response('down', { status: 500 });
		asked.push(init.headers.Authorization);
		return new Response('{"message":"Bad credentials"}', { status: 401 });
	};
	const now = at('2026-12-24T01:00:00Z');
	const options = { ...quiet, store, fetcher, seed: seedFor('a/x'), now, token: 'pasted\n' };
	await assert.rejects(collect(options), /refused the token/);
	assert.deepEqual(asked, ['Bearer pasted']);
	assert.deepEqual(await store.list('days/'), []);
	assert.match((await store.getJson('state/status.json')).run.stopped, /refused the token/);
	assert.equal((await health(store)).ok, false);
});

test('a renamed repository is counted once', () => {
	const record = (repo, id) => ({
		repo,
		id,
		status: 'ok',
		at: '2026-12-24T01:00:00Z',
		total: 1,
		releases: [[id, '1.0.0', '', '', 0, [[id, 'main.js', 1, '', 10]]]]
	});
	const records = new Map([
		['a/old', record('a/old', 1)],
		['a/new', record('a/new', 1)],
		['a/other', record('a/other', 2)]
	]);
	const summary = summarize('2026-12-24', records);
	assert.deepEqual([summary.repeats, summary.releases, summary.downloads], [1, 2, 20]);
});

test('a run that stopped between the summary and the status is made up for', async () => {
	const store = await setUp();
	const options = { ...quiet, store, seed: seedFor('a/x'), now: at('2026-12-24T01:00:00Z') };
	const github = () => fakeGitHub({ 'a/x': [release(1, 5)] }).fetcher;
	await store.put('summaries/2026-12-24.json', '{}');
	const { complete } = await collect({ ...options, fetcher: github() });
	assert.equal(complete, true);
	assert.equal((await store.getJson('summaries/2026-12-24.json')).downloads, 10);
});

test('a day is finished even when every run is cut off early', async () => {
	// Every fourth repository needs a further page, and every fifth a smaller question.
	const names = Array.from({ length: 120 }, (_, i) => `a/p${i}`);
	const repos = Object.fromEntries(
		names.map((name, i) => [
			name,
			Array.from({ length: i % 4 ? 2 : 12 }, (_, r) => release(i * 100 + r + 1, 1))
		])
	);
	const difficult = new Set(names.filter((_, i) => i % 5 === 0));
	const store = await setUp();
	const now = at('2026-12-24T00:07:00Z');
	const done = [];
	for (let run = 0; run < 25; run++) {
		// Each run gets twelve answers, and then GitHub's allowance is spent.
		let answers = 0;
		const github = fakeGitHub(repos, {
			remaining: () => (++answers < 12 ? 4000 : 100),
			fail: (tasks) =>
				tasks.length > 5 && tasks.some((t) => difficult.has(t.repo))
					? new Response('', { status: 502 })
					: null
		});
		const { complete, run: result } = await collect({
			...quiet,
			store,
			fetcher: github.fetcher,
			seed: seedFor(...names),
			now
		});
		done.push(result.done);
		if (complete) break;
	}
	assert.equal(done.at(-1), 120, `done after each run: ${done}`);
	assert.ok(done.every((n, i) => !i || n > done[i - 1]), `a run got nowhere: ${done}`);
	const saved = await read(store, '2026-12-24');
	assert.equal(saved.length, 120);
	assert.ok(saved.every((r) => r.releases.length === r.total));
});

test('a repository that refuses the token is asked about without it', async () => {
	const store = await setUp();
	const github = fakeGitHub({ 'a/x': [release(1, 5)] });
	let open = false;
	const fetcher = async (url, init) => {
		if (url.includes('graphql')) {
			const { query } = JSON.parse(init.body);
			if (!query.includes('"closed"')) return github.fetcher(url, init);
			// GitHub answers for the others in the same question
			const other = query.match(/(r\d+): repository\(owner: "a", name: "x"\)/)?.[1];
			const one = await github.fetcher(url, init).then((r) => r.json());
			const closed = query.match(/(r\d+): repository\(owner: "b", name: "closed"\)/)[1];
			return new Response(
				JSON.stringify({
					data: { ...one.data, [closed]: null, ...(other ? { [other]: one.data[other] } : {}) },
					errors: [{ type: 'FORBIDDEN', path: [closed], message: 'forbids access' }]
				})
			);
		}
		if (!url.includes('api.github.com/repos/b/closed')) return new Response('', { status: 500 });
		assert.equal(init.headers.Authorization, undefined);
		if (!open) return new Response('', { status: 403 });
		if (!url.includes('/releases')) return Response.json({ id: 9, full_name: 'b/closed' });
		const file = { id: 90, name: 'main.js', size: 1, created_at: 'c', download_count: 7 };
		const one = { id: 8, tag_name: 'v1', created_at: 'c', published_at: 'p', assets: [file] };
		return Response.json([
			{ ...one, draft: false, prerelease: true },
			{ ...one, id: 10, draft: true, prerelease: false }
		]);
	};
	const now = at('2026-12-24T01:00:00Z');
	const options = { ...quiet, store, fetcher, seed: seedFor('a/x', 'b/closed'), now };
	const first = await collect(options);
	assert.equal(first.run.missing, 1);
	open = true;
	const { summary } = await collect(options);
	assert.deepEqual(summary.missing, []);
	const saved = (await read(store, '2026-12-24')).find((r) => r.repo === 'b/closed');
	assert.deepEqual(saved.releases, [[8, 'v1', 'c', 'p', 1, [[90, 'main.js', 1, 'c', 7]]]]);
});

test('a few repositories without an answer hold the day open only until the evening', async () => {
	const names = Array.from({ length: 600 }, (_, i) => `a/p${i}`);
	const repos = Object.fromEntries(names.map((name, i) => [name, [release(i + 1, 1)]]));
	const { fetcher } = fakeGitHub(repos, {
		fail: (tasks) =>
			tasks.some((t) => t.repo === 'a/p7') ? new Response('', { status: 502 }) : null
	});
	const options = { ...quiet, store: await setUp(), fetcher, seed: seedFor(...names) };
	const morning = await collect({ ...options, now: at('2026-12-24T04:00:00Z') });
	assert.deepEqual([morning.complete, morning.run.missing], [false, 1]);
	const evening = await collect({ ...options, now: at('2026-12-24T20:07:00Z') });
	assert.equal(evening.complete, true);
	assert.deepEqual(evening.summary.missing, ['a/p7']);
});
