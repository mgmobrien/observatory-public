// Runs the whole site on your computer, with every daily file since 2020 beside it.
//
//   npm ci && npm start
//
// It downloads the files the first time. `npm run history` gets newer ones later.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const env = { ...process.env, VERCEL: '1' }; // Without it the adapter refuses Node 24
/** @param {string} command */
function run(command) {
	console.log(`\n> ${command}`);
	const { status } = spawnSync(command, { stdio: 'inherit', shell: true, env });
	if (status) process.exit(status);
}

if (!fs.existsSync('src/lib/data/observatory-raw/obsidian-plugins-downloads')) run('npm run history');
run('npm run build');
run('npx vite preview');
