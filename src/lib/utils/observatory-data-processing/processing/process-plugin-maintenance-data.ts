// src/lib/utils/observatory-data-processing/processing/process-plugin-maintenance-data.ts
// Writes the public maintenance file from the collected GitHub data, for plugins still listed.
import fs from 'fs';
import { join } from 'path';

const RAW_FILE = join(
	process.cwd(),
	'src/lib/data/observatory-raw/github-maintenance/maintenance.json'
);
const DIRECTORY_FILE = join(process.cwd(), 'static/observatory/plugin-directory.json');
const OUTPUT_FILE = join(process.cwd(), 'static/observatory/plugin-maintenance.json');

if (!fs.existsSync(RAW_FILE)) {
	console.warn('No GitHub maintenance data collected yet, skipping');
} else {
	const records = JSON.parse(fs.readFileSync(RAW_FILE, 'utf-8'));
	const { plugins } = JSON.parse(fs.readFileSync(DIRECTORY_FILE, 'utf-8'));

	const lines = plugins
		.filter(({ id }: { id: string }) => records[id])
		.map(({ id }: { id: string }) => {
			const { listedRepo, ...record } = records[id];
			return `${JSON.stringify(id)}:${JSON.stringify({ repo: listedRepo, ...record })}`;
		})
		.sort();

	fs.writeFileSync(OUTPUT_FILE, `{\n${lines.join(',\n')}\n}\n`);
	console.log(`Maintenance data written for ${lines.length} of ${plugins.length} plugins`);
}
