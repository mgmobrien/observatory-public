// Checks that the live site works and is showing fresh data.
// Prints a Markdown report and exits 1 if anything is wrong.
//
// Usage: node scripts/monitoring/check-site.mjs [base URL]
const base = (process.argv[2] || 'https://observatory.md').replace(/\/$/, '');
const MAX_AGE_HOURS = 60; // the nightly run can start many hours late

const get = async (path) => {
	for (let attempt = 1; ; attempt++) {
		try {
			const res = await fetch(base + path, { signal: AbortSignal.timeout(30_000) });
			if (res.status >= 500 && attempt < 3) throw new Error(`HTTP ${res.status}`);
			return { res, body: await res.text() };
		} catch (error) {
			if (attempt >= 3) throw error;
			await new Promise((r) => setTimeout(r, 10_000));
		}
	}
};

const page = (path, ...needles) => [
	path,
	async () => {
		const { res, body } = await get(path);
		if (res.status !== 200) return `returned HTTP ${res.status}`;
		// The privacy page promises none. Vercel can add its own, which tests can't see.
		if (res.headers.has('set-cookie')) return 'sets a cookie';
		const missing = needles.filter((n) => !body.includes(n));
		return missing.length ? `is missing: ${missing.join(', ')}` : null;
	}
];

const checks = [
	page('/', '<title>', 'plausible.io/js/', 'rel="canonical"'),
	page('/plugins', '<title>', 'rel="canonical"'),
	page('/plugins/dataview', 'Dataview', 'rel="canonical"'),
	page('/categories', '<title>'),
	page('/categories/ai-assistance', '<title>'),
	page('/privacy', 'cookies'),
	page('/robots.txt', 'Sitemap:'),
	page('/og/plugin/dataview.png'),
	[
		'/sitemap.xml',
		async () => {
			const { res, body } = await get('/sitemap.xml');
			if (res.status !== 200) return `returned HTTP ${res.status}`;
			const count = body.split('<loc>').length - 1;
			return count < 10_000 ? `lists only ${count} pages` : null;
		}
	],
	[
		'an unknown plugin page',
		async () => {
			const { res } = await get('/plugins/this-plugin-does-not-exist');
			return res.status === 404 ? null : `returned HTTP ${res.status} instead of 404`;
		}
	],
	[
		'data freshness',
		async () => {
			const { body } = await get('/observatory/plugin-directory.json');
			const updated = new Date(JSON.parse(body).lastUpdated);
			const hours = (Date.now() - updated.getTime()) / 3_600_000;
			return hours <= MAX_AGE_HOURS ? null : `is ${Math.round(hours)} hours old`;
		}
	],
	[
		'our own download counts from GitHub',
		async () => {
			const { res, body } = await get('/api/release-counts/status');
			if (res.status !== 200) return `returned HTTP ${res.status}`;
			const { ok, problem } = JSON.parse(body);
			// Time to set it up and take the first count. From this day on it must work.
			if (Date.now() < Date.parse('2026-12-28')) return null;
			return ok ? null : `have a problem: ${problem}`;
		}
	],
	[
		'the weekly check of saved searches',
		async () => {
			// Time to release the address
			if (Date.now() < Date.parse('2026-12-29')) return null;
			const { res, body } = await get('/api/searches/status');
			if (res.status !== 200) return `returned HTTP ${res.status}`;
			const { ok, problem } = JSON.parse(body);
			return ok ? null : `has a problem: ${problem}`;
		}
	]
];

const problems = [];
for (const [name, check] of checks) {
	let problem;
	try {
		problem = await check();
	} catch (error) {
		problem = `could not be checked: ${error.cause?.code ?? error.message}`;
	}
	console.log(`- ${problem ? '❌' : '✅'} ${name}${problem ? ` ${problem}` : ''}`);
	if (problem) problems.push(name);
}
process.exitCode = problems.length ? 1 : 0;
