// Works out the site's numbers again from the daily files, as the nightly update does. Get the files
// first with `npm run history`. Takes a few minutes, and nothing is sent anywhere.
//
//   npm run numbers
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const DAYS = 'src/lib/data/observatory-raw/obsidian-plugins-downloads';
if (!fs.existsSync(DAYS)) {
	console.error('The daily files are missing. Run "npm run history" first.');
	process.exit(1);
}
const FOLDER = 'src/lib/utils/observatory-data-processing/processing';
// In the order of the nightly update, because some read what an earlier one wrote
const SCRIPTS = [
	'process-plugin-versions-by-category',
	'process-top-plugins-data',
	'process-categories-data',
	'process-plugin-directory-data',
	'process-ecosystem-growth',
	'process-newest-counts',
	'process-plugin-maintenance-data',
	'process-makers'
];
fs.mkdirSync('static/observatory/plugin-history', { recursive: true });
for (const script of SCRIPTS) {
	console.log(`\n${script}`);
	const { status } = spawnSync(process.execPath, ['--import', 'tsx', `${FOLDER}/${script}.ts`], { stdio: 'inherit' });
	if (status) process.exit(status);
}
