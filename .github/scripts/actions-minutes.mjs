// Prints about how many GitHub Actions minutes this repository used this month. Exits 3 above the
// warning share, since the release stops when the minutes run out.
//
// GitHub shows the exact number only to the account's owner, at https://github.com/settings/billing.
// This adds up how long each job took, in whole minutes, as GitHub bills them. It leaves out other
// repositories, so the real number can be higher.
//
// Needs GH_TOKEN and GH_REPO.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const INCLUDED = 3000; // a month, with GitHub Pro
const WARN_AT = 0.7;

/** Run several jobs. For the others, how long the run took is close enough, and one request less. */
const SEVERAL_JOBS = ['check.yml', 'release.yml'];
/** A run that took longer may have waited for hours before its job started, which costs nothing */
const LONG = 15;

const { GH_REPO } = process.env;
const today = new Date();
const month = today.toISOString().slice(0, 7);
const minutes = new Map();
const add = (name, took) => minutes.set(name, (minutes.get(name) ?? 0) + took);
/** Runs whose jobs have to be looked up */
const lookUp = [];

const ask = async (path) => {
	const { stdout } = await promisify(execFile)('gh', ['api', `repos/${GH_REPO}/actions/${path}`], {
		maxBuffer: 64 * 1024 * 1024
	});
	return JSON.parse(stdout);
};
const whole = (from, to) => Math.max(0, Math.ceil((Date.parse(to) - Date.parse(from)) / 60_000));

for (let day = 1; day <= today.getUTCDate(); day++) {
	// One day at a time, because GitHub lists at most 1,000 runs for a search
	const date = `${month}-${String(day).padStart(2, '0')}`;
	for (let page = 1; ; page++) {
		const { workflow_runs: runs } = await ask(`runs?created=${date}&per_page=100&page=${page}`);
		for (const { id, path, status, conclusion, run_started_at, updated_at } of runs) {
			if (status !== 'completed' || conclusion === 'skipped') continue;
			const name = path.split('/').at(-1);
			const took = whole(run_started_at, updated_at);
			if (SEVERAL_JOBS.includes(name) || took > LONG) lookUp.push({ id, name });
			else add(name, took);
		}
		if (runs.length < 100) break;
	}
}

await Promise.all(
	Array.from({ length: 8 }, async () => {
		for (let run; (run = lookUp.pop()); ) {
			const { jobs } = await ask(`runs/${run.id}/jobs?per_page=100`);
			for (const job of jobs) {
				if (job.completed_at && job.conclusion !== 'skipped')
					add(run.name, whole(job.started_at, job.completed_at));
			}
		}
	})
);

const total = [...minutes.values()].reduce((sum, value) => sum + value, 0);
const share = total / INCLUDED;
const most = [...minutes]
	.sort(([, a], [, b]) => b - a)
	.slice(0, 5)
	.map(([name, value]) => `${name} ${value}`)
	.join(', ');
console.log(
	`About ${total} of ${INCLUDED} GitHub Actions minutes used in ${month} (${Math.round(share * 100)}%). Most by: ${most}.`
);
process.exitCode = share > WARN_AT ? 3 : 0;
