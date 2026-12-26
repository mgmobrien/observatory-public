// Downloads every daily file about plugins that Obsidian published since October 2020, and puts
// them where the scripts expect them. About 40 MB to download, and over 2 GB unpacked.
//
//   npm run history
//
// The site keeps its own copy of the newest themes, so theirs stay in the archives.
// What is in the files: docs/history.md
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createZstdDecompress } from 'node:zlib';

const FROM = 'https://github.com/mgmobrien/observatory-public/releases/download/history';
const FOLDER = 'src/lib/data/observatory-raw';
const FIRST_YEAR = 2020;

if (!createZstdDecompress) throw new Error('This needs Node 24.');
execFileSync('tar', ['--version'], { stdio: 'ignore' });
fs.mkdirSync(FOLDER, { recursive: true });

// Oldest first, so that what every archive could hold ends up as in the newest
const thisYear = new Date().getUTCFullYear();
for (let year = FIRST_YEAR; year <= thisYear; year++) {
	const answer = await fetch(`${FROM}/obsidian-${year}.tar.zst`);
	// A new year has no archive until its first night
	if (answer.status === 404 && year === thisYear) break;
	if (!answer.ok || !answer.body) throw new Error(`The archive of ${year} can't be downloaded (${answer.status})`);
	process.stdout.write(`${year} `);
	const tar = spawn('tar', ['-x', '-f', '-', '-C', FOLDER, '--exclude', 'obsidian-themes-*'], { stdio: ['pipe', 'inherit', 'inherit'] });
	const done = new Promise((resolve, reject) => {
		tar.on('error', reject);
		tar.on('close', (code) => (code ? reject(new Error(`tar stopped with ${code}`)) : resolve(undefined)));
	});
	await Promise.all([pipeline(Readable.fromWeb(answer.body), createZstdDecompress(), tar.stdin), done]);
}
const days = fs.readdirSync(`${FOLDER}/obsidian-plugins-downloads`).sort();
console.log(`\n${days.length} days of downloads, from ${days[0].slice(10, 20)} to ${days.at(-1)?.slice(10, 20)}, in ${FOLDER}`);
