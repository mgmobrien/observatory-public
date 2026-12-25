// Asks GitHub for the download counts of every file in every release.
const GRAPHQL_URL = 'https://api.github.com/graphql';
const PLUGIN_LIST_URL =
	'https://raw.githubusercontent.com/obsidianmd/obsidian-releases/HEAD/community-plugins.json';
const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const MAX_ATTEMPTS = 4;
const FILES_PER_RELEASE = 10;

/** GitHub's allowance is nearly spent, or it asked for a long pause. Stop and carry on later. */
export class OutOfAllowance extends Error {}
/** GitHub gave up on this question. A smaller one may work. */
export class TooLarge extends Error {}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** [number, name, size, made at, downloads] */
export type FileCount = [number | string, string, number, string, number];
/** [number, tag, made at, published at, 1 for a beta, files] */
export type ReleaseCount = [number, string, string, string | null, 0 | 1, FileCount[]];

export type RepoRecord =
	| { repo: string; at: string; status: 'not_found' }
	| {
			repo: string;
			at: string;
			status: 'ok';
			id: number;
			name: string;
			total: number;
			releases: ReleaseCount[];
	  };

/** A question still to be asked about one repository */
export interface Task {
	repo: string;
	first: number;
	after?: string;
	releases?: ReleaseCount[];
	/** How many releases GitHub says there are */
	total?: number;
	tries?: number;
	reason?: string;
}

interface Options {
	token: string;
	reserve?: number;
	fetcher?: typeof fetch;
	pause?: (ms: number) => Promise<unknown>;
	deadline?: number;
}

/**
 * GitHub's own number for a file. The id GitHub gives here is that number packed
 * in base64, and the number is what its other interface and our 2025 archive use.
 */
export function assetNumber(nodeId: string) {
	const bytes = Buffer.from(nodeId.replace(/^RA_/, ''), 'base64url');
	// [0, repository number, file number] as MessagePack
	if (bytes[0] !== 0x93) return nodeId;
	const numbers: number[] = [];
	let at = 1;
	while (at < bytes.length) {
		const kind = bytes[at++];
		if (kind < 0x80) {
			numbers.push(kind);
			continue;
		}
		const size = { 0xcc: 1, 0xcd: 2, 0xce: 4, 0xcf: 8 }[kind];
		if (!size) return nodeId;
		numbers.push(Number(`0x${bytes.subarray(at, at + size).toString('hex')}`));
		at += size;
	}
	return numbers.length === 3 ? numbers[2] : nodeId;
}

export async function fetchPluginList(fetcher: typeof fetch = fetch) {
	const response = await fetcher(PLUGIN_LIST_URL, { signal: AbortSignal.timeout(60_000) });
	if (!response.ok) throw new Error(`Obsidian's plugin list answered HTTP ${response.status}`);
	const list: { id?: string; repo?: string }[] = await response.json();
	const plugins = list.filter((p): p is { id: string; repo: string } =>
		Boolean(p.id && REPO.test(p.repo ?? ''))
	);
	if (plugins.length < 5000) throw new Error(`Obsidian's list has only ${plugins.length} plugins`);
	return plugins.map((p) => ({ id: p.id, repo: p.repo }));
}

interface GitHubError {
	type?: string;
	message?: string;
	path?: (string | number)[];
}

export class GitHub {
	remaining: number | null = null;
	points = 0;
	requests = 0;
	private resumeAt = 0;
	private options: Required<Options>;

	constructor({
		token,
		reserve = 500,
		fetcher = fetch,
		pause = sleep,
		deadline = Infinity
	}: Options) {
		this.options = { token, reserve, fetcher, pause, deadline };
	}

	async query(query: string): Promise<{ data: any; errors: GitHubError[] }> {
		const { token, reserve, fetcher, pause, deadline } = this.options;
		if (this.remaining !== null && this.remaining <= reserve) {
			throw new OutOfAllowance(`${this.remaining} points left this hour`);
		}
		for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
			// When GitHub asks one worker to pause, the others pause with it.
			const hold = this.resumeAt - Date.now();
			if (hold > 0) {
				if (this.resumeAt > deadline) throw new OutOfAllowance('GitHub asked for a pause');
				await pause(hold);
			}
			let wait = 2 ** attempt * 1000;
			let response: Response;
			let body: string;
			try {
				this.requests++;
				response = await fetcher(GRAPHQL_URL, {
					method: 'POST',
					headers: {
						Authorization: `Bearer ${token.trim()}`,
						'Content-Type': 'application/json',
						'User-Agent': 'release-counts'
					},
					body: JSON.stringify({ query }),
					signal: AbortSignal.timeout(60_000)
				});
				body = await response.text();
			} catch {
				await pause(wait);
				continue;
			}
			if (response.status === 401) throw new Error('GitHub refused the token (401)');
			if (response.status === 502 || response.status === 504) {
				throw new TooLarge(`HTTP ${response.status}`);
			}
			if (response.status === 403 || response.status === 429) {
				if (response.headers.get('x-ratelimit-remaining') === '0') {
					throw new OutOfAllowance('the hourly limit is reached');
				}
				wait = Number(response.headers.get('retry-after') ?? 60) * 1000;
				if (wait > 120_000 || Date.now() + wait > deadline) {
					throw new OutOfAllowance(`GitHub asked for a pause of ${wait / 1000} s`);
				}
				this.resumeAt = Math.max(this.resumeAt, Date.now() + wait);
				continue;
			}
			let answer: { data?: any; errors?: GitHubError[] };
			try {
				answer = JSON.parse(body);
			} catch {
				await pause(wait);
				continue;
			}
			const errors = answer.errors ?? [];
			if (errors.some((e) => /RATE_LIMIT/.test(e.type ?? ''))) {
				throw new OutOfAllowance('the hourly limit is reached');
			}
			if (!response.ok) {
				await pause(wait);
				continue;
			}
			// An error that names no repository could be about any of them.
			if (!answer.data || errors.some((e) => !e.path?.length)) {
				throw new TooLarge(JSON.stringify(errors).slice(0, 300));
			}
			if (answer.data.rateLimit) {
				this.remaining = answer.data.rateLimit.remaining;
				this.points += answer.data.rateLimit.cost;
			}
			return { data: answer.data, errors };
		}
		throw new TooLarge(`no usable answer in ${MAX_ATTEMPTS} attempts`);
	}
}

const FILES = `pageInfo { hasNextPage endCursor } nodes { id name size createdAt downloadCount }`;

function repoQuestion(task: Task, alias: string) {
	const [owner, name] = task.repo.split('/').map((part) => JSON.stringify(part));
	const after = task.after ? `, after: ${JSON.stringify(task.after)}` : '';
	return `${alias}: repository(owner: ${owner}, name: ${name}) {
		databaseId nameWithOwner
		releases(first: ${task.first}${after}, orderBy: { field: CREATED_AT, direction: DESC }) {
			totalCount pageInfo { hasNextPage endCursor }
			nodes { id databaseId tagName createdAt publishedAt isDraft isPrerelease
				releaseAssets(first: ${FILES_PER_RELEASE}) { ${FILES} } }
		}
	}`;
}

const file = (f: any): FileCount => [
	assetNumber(f.id),
	f.name,
	f.size,
	f.createdAt,
	f.downloadCount
];

/** The files of a release beyond the first ten. */
async function moreFiles(github: GitHub, releaseId: string, cursor: string | null) {
	const files: FileCount[] = [];
	while (cursor) {
		const { data, errors } = await github.query(`{ rateLimit { cost remaining }
			node(id: ${JSON.stringify(releaseId)}) { ... on Release {
				releaseAssets(first: 50, after: ${JSON.stringify(cursor)}) { ${FILES} } } } }`);
		const page = data.node?.releaseAssets;
		if (errors.length || !page) throw new TooLarge('the rest of a release is missing');
		files.push(...page.nodes.map(file));
		cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
	}
	return files;
}

/**
 * Ask about several repositories at once. Returns finished records, and tasks still
 * to do: further pages, and repositories GitHub gave no complete answer about.
 */
export async function fetchBatch(github: GitHub, tasks: Task[], now = () => new Date()) {
	const question = tasks.map((task, i) => repoQuestion(task, `r${i}`)).join('\n');
	let answer: Awaited<ReturnType<GitHub['query']>>;
	try {
		answer = await github.query(`{ rateLimit { cost remaining } ${question} }`);
	} catch (error) {
		if (!(error instanceof TooLarge)) throw error;
		return {
			records: [] as RepoRecord[],
			again: tasks.map((task) => smaller(task, error.message))
		};
	}

	const notFound = new Set<string>();
	const broken = new Map<string, string | undefined>();
	for (const error of answer.errors) {
		const path = error.path ?? [];
		const alias = String(path[0]);
		if (error.type === 'NOT_FOUND' && path.length === 1) notFound.add(alias);
		else broken.set(alias, error.type ?? error.message);
	}

	const records: RepoRecord[] = [];
	const again: Task[] = [];
	const at = now().toISOString();
	for (const [i, task] of tasks.entries()) {
		const alias = `r${i}`;
		const repo = answer.data[alias];
		if (notFound.has(alias)) {
			records.push({ repo: task.repo, at, status: 'not_found' });
			continue;
		}
		const page = repo?.releases;
		if (
			broken.has(alias) ||
			!page?.nodes ||
			page.nodes.some((r: any) => !r?.releaseAssets?.nodes)
		) {
			const total = page?.totalCount ?? task.total;
			again.push(smaller({ ...task, total }, broken.get(alias) ?? 'incomplete answer'));
			continue;
		}
		const releases: ReleaseCount[] = [];
		try {
			for (const r of page.nodes) {
				if (r.isDraft) continue; // only a repository's owner can see these
				const files = r.releaseAssets.nodes.map(file);
				const { hasNextPage, endCursor } = r.releaseAssets.pageInfo;
				if (hasNextPage) files.push(...(await moreFiles(github, r.id, endCursor)));
				releases.push([
					r.databaseId,
					r.tagName,
					r.createdAt,
					r.publishedAt,
					r.isPrerelease ? 1 : 0,
					files
				]);
			}
		} catch (error) {
			if (!(error instanceof TooLarge)) throw error;
			again.push(smaller({ ...task, total: page.totalCount }, error.message));
			continue;
		}
		const sofar = [...(task.releases ?? []), ...releases];
		if (page.pageInfo.hasNextPage) {
			again.push({
				...task,
				after: page.pageInfo.endCursor,
				first: 100,
				releases: sofar,
				total: page.totalCount,
				tries: 0
			});
			continue;
		}
		// A release made while we were turning pages can push another onto the next page.
		const unique = [...new Map(sofar.map((r) => [r[0], r])).values()];
		records.push({
			repo: task.repo,
			at,
			status: 'ok',
			id: repo.databaseId,
			name: repo.nameWithOwner,
			total: page.totalCount,
			releases: unique
		});
	}
	return { records, again };
}

const smaller = (task: Task, reason: string): Task => ({
	...task,
	reason,
	tries: (task.tries ?? 0) + 1,
	first: Math.max(5, Math.ceil(task.first / 2))
});

/**
 * An organization can refuse a token, for example one that never expires. What it
 * publishes is still open to everyone, so ask the way any visitor could. GitHub allows
 * only 60 such questions an hour, so this is for the few that refuse us.
 */
export async function fetchPublic(
	repo: string,
	fetcher: typeof fetch = fetch,
	now = () => new Date()
): Promise<RepoRecord> {
	const ask = async (path: string) => {
		const response = await fetcher(`https://api.github.com/repos/${repo}${path}`, {
			headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'release-counts' },
			signal: AbortSignal.timeout(60_000)
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		return response.json();
	};
	const at = now().toISOString();
	const { id, full_name } = await ask('');
	const releases = new Map<number, ReleaseCount>();
	let page = 1;
	let found: any[];
	do {
		found = await ask(`/releases?per_page=100&page=${page++}`);
		for (const r of found) {
			if (r.draft) continue;
			const files = r.assets.map((f: any) => [
				f.id,
				f.name,
				f.size,
				f.created_at,
				f.download_count
			]);
			releases.set(r.id, [
				r.id,
				r.tag_name,
				r.created_at,
				r.published_at,
				r.prerelease ? 1 : 0,
				files
			]);
		}
	} while (found.length === 100);
	return {
		repo,
		at,
		status: 'ok',
		id,
		name: full_name,
		total: releases.size,
		releases: [...releases.values()]
	};
}
