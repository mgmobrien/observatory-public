// Saves one count a day of every release file of every plugin.
//
// A day is a folder of parts, and no part is ever changed or deleted. A run saves a
// part every few minutes, so a run that is cut off loses little, and the next run
// of the day asks only about the repositories still missing.
import { randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { GitHub, OutOfAllowance, fetchBatch, fetchPluginList, fetchPublic } from './github.js';
import type { RepoRecord, Task } from './github.js';
import type { Store } from './store.js';

/** Everything we know about a repository, by its name in lowercase */
export type Repos = Record<
	string,
	{
		repo: string;
		plugins: string[];
		since: string;
		listed?: boolean;
		id?: number;
		total?: number;
		lastSeen?: string;
		/** The last day we asked about it, answered or not */
		tried?: string;
		/** How often it failed that day. From two on, it is asked about alone. */
		tries?: number;
	}
>;

export interface Summary {
	day: string;
	repos: number;
	notFound: number;
	/** Names GitHub answered for with a repository already counted, usually after a rename */
	repeats: number;
	releases: number;
	betas: number;
	files: number;
	downloads: number;
	firstCount: string | null;
	lastCount: string | null;
	/** Repositories where GitHub's own total says there is a release it didn't show us */
	short: string[];
	problems: string[];
	missing?: string[];
}

interface Status {
	latest?: Summary | null;
	run?: { at: string; done: number; missing: number; stopped: string | null };
}

const RELEASES_PER_QUESTION = 150;
const REPOS_PER_QUESTION = 30;
const MAX_TRIES = 6;
/** Follow-up questions wait until this many can be asked together */
const FOLLOW_UPS = 10;
/** How many repositories that refuse our token are asked about without it, in one run */
const WITHOUT_TOKEN = 10;
/** From this hour (UTC) on, a day may close with a few repositories missing */
const LAST_TRIES = 20;
/** Near the end of a run they no longer wait, because a run that ends forgets them */
const LAST_MINUTES = 2;
const STATE = 'state/repos.json.gz';
const STATUS = 'state/status.json';

export const pack = (value: unknown) => gzipSync(JSON.stringify(value));
export const unpack = (bytes: Buffer) => JSON.parse(gunzipSync(bytes).toString());
export const packLines = (rows: unknown[]) =>
	gzipSync(rows.map((r) => JSON.stringify(r) + '\n').join(''));
export const unpackLines = (bytes: Buffer): RepoRecord[] =>
	gunzipSync(bytes)
		.toString()
		.split('\n')
		.filter(Boolean)
		.map((line) => JSON.parse(line));

/** Add today's list to every repository we have ever known. Nothing is dropped. */
export function mergeList(known: Repos, plugins: { id: string; repo: string }[], day: string) {
	const repos = structuredClone(known);
	for (const entry of Object.values(repos)) entry.listed = false;
	for (const { id, repo } of plugins) {
		const entry = (repos[repo.toLowerCase()] ??= { repo, plugins: [], since: day });
		entry.repo = repo;
		entry.listed = true;
		if (!entry.plugins.includes(id)) entry.plugins.push(id);
	}
	return repos;
}

/** Group the questions so that each asks for about the same number of releases. */
export function plan(tasks: Task[], scale = 1) {
	const batches: Task[][] = [];
	let batch: Task[] = [];
	let weight = 0;
	for (const task of tasks) {
		// Something that failed twice is asked about alone.
		const alone = (task.tries ?? 0) >= 2;
		const full = weight + task.first > RELEASES_PER_QUESTION * scale;
		if (batch.length && (alone || full || batch.length >= REPOS_PER_QUESTION * scale)) {
			batches.push(batch);
			batch = [];
			weight = 0;
		}
		batch.push(task);
		weight += alone ? Infinity : task.first;
	}
	if (batch.length) batches.push(batch);
	return batches;
}

async function readDay(store: Store, day: string) {
	const records = new Map<string, RepoRecord>();
	for (const path of await store.list(`days/${day}/`)) {
		if (!path.endsWith('.ndjson.gz')) continue;
		for (const record of unpackLines((await store.get(path))!)) {
			if (!records.has(record.repo.toLowerCase())) records.set(record.repo.toLowerCase(), record);
		}
	}
	return records;
}

/** What a finished day holds, and anything odd about it beside the day before. */
export function summarize(
	day: string,
	records: Map<string, RepoRecord>,
	previous?: Summary | null
): Summary {
	const s = { day, repos: 0, notFound: 0, repeats: 0, releases: 0, betas: 0, files: 0, downloads: 0 };
	let first: string | null = null;
	let last: string | null = null;
	// GitHub answers for a renamed repository under its old name too. Count it once.
	const counted = new Set<number>();
	for (const record of records.values()) {
		s.repos++;
		if (!first || record.at < first) first = record.at;
		if (!last || record.at > last) last = record.at;
		if (record.status !== 'ok') {
			s.notFound++;
			continue;
		}
		if (counted.has(record.id)) {
			s.repeats++;
			continue;
		}
		counted.add(record.id);
		for (const [, , , , beta, files] of record.releases) {
			s.releases++;
			s.betas += beta;
			for (const [, , , , downloads] of files) {
				s.files++;
				s.downloads += downloads;
			}
		}
	}
	const short = [...records.values()]
		.filter((r) => r.status === 'ok' && r.releases.length < r.total)
		.map((r) => r.repo);
	const problems: string[] = [];
	if (short.length > s.repos * 0.01) problems.push('many release lists are incomplete');
	if (s.repos && s.notFound > s.repos * 0.25) problems.push('GitHub found too few repositories');
	if (previous) {
		if (s.notFound > previous.notFound + s.repos * 0.02)
			problems.push('many repositories vanished');
		if (s.releases < previous.releases * 0.98) problems.push('many releases vanished');
		if (s.downloads < previous.downloads * 0.98) problems.push('total downloads fell');
	}
	return { ...s, firstCount: first, lastCount: last, short, problems };
}

export async function collect({
	store,
	token,
	seed = {},
	hints = {},
	minutes = 11,
	workers = 3,
	reserve = 500,
	limit = Infinity,
	fetcher = fetch,
	now = () => new Date(),
	pause,
	savePartEvery = 400,
	log = console.log
}: {
	store: Store;
	token: string;
	/** Repositories to start from when nothing has been saved yet */
	seed?: Repos;
	/** About how many releases a plugin has, to ask for the right number the first time */
	hints?: Record<string, number>;
	minutes?: number;
	workers?: number;
	/** Points of GitHub's hourly allowance to leave for other work */
	reserve?: number;
	limit?: number;
	fetcher?: typeof fetch;
	now?: () => Date;
	pause?: (ms: number) => Promise<unknown>;
	savePartEvery?: number;
	log?: (line: string) => void;
}) {
	const started = now();
	const day = started.toISOString().slice(0, 10);
	const deadline = started.getTime() + minutes * 60_000;

	const status = (await store.getJson<Status>(STATUS)) ?? {};
	if (status.latest?.day === day) {
		log(`${day} is already complete`);
		return { day, complete: true, summary: status.latest };
	}

	const stateFile = await store.get(STATE);
	let repos: Repos = stateFile ? unpack(stateFile) : structuredClone(seed);
	try {
		repos = mergeList(repos, await fetchPluginList(fetcher), day);
	} catch (error) {
		// We don't depend on that list: carry on with every repository we know.
		log(`Using the last known list of plugins: ${(error as Error).message}`);
	}
	if (!Object.keys(repos).length) throw new Error('No repositories to ask about');

	const records = await readDay(store, day);
	const tasks = Object.entries(repos)
		.filter(([key]) => !records.has(key))
		// Ask first about those not asked today, so that a few difficult ones can't hold up the rest.
		.sort(([, a], [, b]) => Number(a.tried === day) - Number(b.tried === day))
		.slice(0, limit)
		.map(([, { repo, total, plugins, tried, tries }]) => {
			// A few spare places, so that new releases don't need a second question.
			const expected = total ?? Math.max(0, ...plugins.map((id) => hints[id] ?? 0));
			const first = Math.min(100, Math.max(5, expected + 3));
			return { repo, first, tries: tried === day ? tries : 0 };
		});
	log(`${day}: ${records.size} repositories done earlier, ${tasks.length} to go`);

	const github = new GitHub({ token, reserve, fetcher, pause, deadline });
	let gaveUp: Task[] = [];
	/** Why repositories had to be asked about again, to see what slows a day down */
	const reasons: Record<string, number> = {};
	let fresh: RepoRecord[] = [];
	let stop: Error | null = null;

	const savePart = async () => {
		if (!fresh.length) return;
		const rows = fresh;
		fresh = [];
		const stamp = now().toISOString().replace(/[-:]/g, '').replace(/\..*/, 'Z');
		await store.put(
			`days/${day}/${stamp}-${randomBytes(3).toString('hex')}.ndjson.gz`,
			packLines(rows)
		);
		for (const row of rows) records.set(row.repo.toLowerCase(), row);
	};

	const queue = plan(tasks);
	// Further pages, and repositories that need a smaller question. They go before new
	// repositories: a run has no memory of them once it ends.
	let followUps: Task[] = [];
	const nextBatch = () => {
		const hurry = now().getTime() > deadline - LAST_MINUTES * 60_000;
		if (followUps.length && (followUps.length >= FOLLOW_UPS || !queue.length || hurry)) {
			const [batch, ...rest] = plan(followUps, 1 / 2);
			followUps = rest.flat();
			return batch;
		}
		return queue.shift();
	};
	await Promise.all(
		Array.from({ length: workers }, async () => {
			while (!stop) {
				const batch = nextBatch();
				if (!batch) break;
				if (now().getTime() > deadline) {
					stop = new OutOfAllowance('out of time');
					break;
				}
				let result;
				try {
					result = await fetchBatch(github, batch, now);
				} catch (error) {
					stop = error as Error;
					break;
				}
				for (const { repo } of batch) {
					Object.assign(repos[repo.toLowerCase()], { tried: day, tries: 0 });
				}
				fresh.push(...result.records);
				for (const task of result.again) {
					// Remembered even if the run ends here, so that the next one asks better.
					const known = repos[task.repo.toLowerCase()];
					known.total = task.total ?? known.total;
					known.tries = Math.min(task.tries ?? 0, 2);
					const reason = task.tries ? (task.reason ?? 'unknown').slice(0, 80) : 'further page';
					reasons[reason] = (reasons[reason] ?? 0) + 1;
					const refused = task.reason === 'FORBIDDEN';
					(refused || (task.tries ?? 0) >= MAX_TRIES ? gaveUp : followUps).push(task);
				}
				if (fresh.length >= savePartEvery) await savePart();
			}
		})
	);
	for (const task of gaveUp.filter((t) => t.reason === 'FORBIDDEN').slice(0, WITHOUT_TOKEN)) {
		try {
			fresh.push(await fetchPublic(task.repo, fetcher, now));
			gaveUp = gaveUp.filter((t) => t !== task);
		} catch (error) {
			task.reason = `the token is refused, and without it: ${(error as Error).message}`;
		}
	}
	await savePart();
	log(`${github.requests} questions, ${github.points} points, ${github.remaining} left`);
	log(`Asked again: ${JSON.stringify(reasons)}`);
	// TypeScript can't see that the workers above may have set it
	const stopped = stop as Error | null;
	if (stopped) log(`Stopped early: ${stopped.message}`);
	for (const task of gaveUp.slice(0, 20)) log(`No full answer about ${task.repo}: ${task.reason}`);

	for (const [key, record] of records) {
		if (record.status === 'ok' && repos[key]) {
			Object.assign(repos[key], { id: record.id, total: record.total, lastSeen: day });
		}
	}
	await store.put(STATE, pack(repos), { replace: true });

	const missing = Object.keys(repos).filter((key) => !records.has(key)).length;
	// A handful of repositories that GitHub can't answer for must not hold up the day,
	// but until the evening the next runs try them again.
	const allowed = now().getUTCHours() < LAST_TRIES ? 0 : Object.keys(repos).length * 0.002;
	const complete = !stopped && missing <= allowed;
	const run = {
		at: now().toISOString(),
		done: records.size,
		missing,
		stopped: stopped?.message ?? null
	};
	let summary: Summary | null = null;
	if (complete) {
		summary = { ...summarize(day, records, status.latest), missing: gaveUp.map((t) => t.repo) };
		// It can be worked out again from the saved parts, so a run that stopped right here may redo it.
		await store.put(`summaries/${day}.json`, JSON.stringify(summary), { replace: true });
		log(JSON.stringify(summary));
	}
	await store.put(STATUS, JSON.stringify({ latest: summary ?? status.latest ?? null, run }), {
		replace: true
	});
	if (stopped && !(stopped instanceof OutOfAllowance)) throw stopped;
	return { day, complete, summary, run };
}

const MAX_AGE_HOURS = 40;

/** What the hourly check may know. It holds no counts, because anyone can open it. */
export async function health(store: Store, now = new Date()) {
	const status = await store.getJson<Status>(STATUS);
	const latest = status?.latest;
	if (!latest) return { ok: false, problem: 'no day has been saved yet' };
	const hours = Math.round((now.getTime() - new Date(latest.lastCount ?? 0).getTime()) / 3_600_000);
	const problem =
		hours > MAX_AGE_HOURS
			? `the last full count is ${hours} hours old`
			: latest.problems.length
				? latest.problems.join(', ')
				: null;
	return { ok: !problem, problem, day: latest.day };
}
