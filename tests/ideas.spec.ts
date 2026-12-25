import { expect, test } from '@playwright/test';
import { MAX_ADDED_LINES, MAX_FILES, reasonsToStop } from '../scripts/ideas/check-change.mjs';

const change = (path: string, ...added: string[]) => [{ path, added }];

test('a small page with a test may go to review', () => {
	expect(
		reasonsToStop([
			{ path: 'src/routes/new.md/+server.ts', added: ["import { json } from '@sveltejs/kit';"] },
			{ path: 'src/lib/format.ts', added: ['// See https://observatory.md/data'] },
			{ path: 'tests/new.spec.ts', added: ["test('lists new plugins', () => {});"] }
		])
	).toEqual([]);
});

test('checks, rules, data, settings and private storage need a person', () => {
	for (const path of [
		'.github/workflows/check.yml',
		'AGENTS.md',
		'docs/operations.md',
		'package.json',
		'scripts/gate/check-data.mjs',
		'scripts/ideas/check-change.mjs',
		'src/hooks.server.ts',
		'src/lib/data/observatory-raw/day.ts',
		'src/lib/server/requests.ts',
		'src/routes/api/requests/+server.ts',
		'src/routes/new/+page.svelte (deleted or special)',
		'src/routes/privacy/+page.svelte',
		'vercel.json'
	]) {
		expect(reasonsToStop(change(path, 'x')), path).toHaveLength(1);
	}
});

test('code that reaches for secrets, raw HTML or another site needs a person', () => {
	for (const line of [
		"import { env } from '$env/dynamic/private';",
		'const all = process.env;',
		"globalThis['pro' + 'cess']",
		"await import('fs')",
		"(() => {}).constructor('return this')()",
		'{@html text}',
		"import { saveRequest } from '$lib/server/requests';",
		"fetch('https://example.com/' + text)",
		'<img src="//example.com/x.png">',
		'const isAdmin = false; //\u202e } if',
		"const name = '\\u0065nv';",
		'const run = atob(text);',
		`const data = '${'aGVsbG8'.repeat(40)}';`
	]) {
		expect(reasonsToStop(change('src/routes/new/+page.svelte', line)), line).not.toEqual([]);
	}
});

test('a large or empty change needs a person', () => {
	const many = Array.from({ length: MAX_FILES + 1 }, (_, i) => ({
		path: `src/lib/a${i}.ts`,
		added: []
	}));
	expect(reasonsToStop(many)).toHaveLength(1);
	const long = Array<string>(MAX_ADDED_LINES + 1).fill('x');
	expect(reasonsToStop(change('src/lib/a.ts', ...long))).toHaveLength(1);
	expect(reasonsToStop([])).toHaveLength(1);
});
