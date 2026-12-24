// Fails when svelte-check finds more type errors than the known backlog.
// Lower KNOWN_ERRORS whenever errors are fixed; never raise it.
import { spawnSync } from 'node:child_process';

const KNOWN_ERRORS = 46;

const { stdout } = spawnSync('npm', ['run', 'check', '--', '--output', 'machine'], {
	encoding: 'utf8',
	maxBuffer: 1024 ** 3
});
const found = stdout.match(/COMPLETED \d+ FILES (\d+) ERRORS/)?.[1];
if (found === undefined) {
	console.log(`::error::svelte-check did not finish.\n${stdout.slice(-2000)}`);
	process.exitCode = 1;
} else if (Number(found) > KNOWN_ERRORS) {
	console.log(stdout.split('\n').filter((line) => line.includes(' ERROR ')).join('\n'));
	console.log(`::error::${found} type errors, up from ${KNOWN_ERRORS}.`);
	process.exitCode = 1;
} else {
	console.log(`${found} type errors, ${KNOWN_ERRORS} allowed.`);
}
