// The raw data keeps blocked plugins, so every script that reads it has to filter with this.
// plugin_listing.py does the same for Python.
import fs from 'fs';
import { join } from 'path';
import { blockedPlugins, isBlocked, isBlockedRepo } from '../../../blocked-plugins';

export { isBlocked, isBlockedRepo };

const METADATA_DIR = join(process.cwd(), 'src/lib/data/observatory-raw/obsidian-plugins-metadata');

// The download counts hold only ids, so ask the newest plugin list which repositories they belong to
const ids = new Set(blockedPlugins.keys());
const newestList = fs
	.readdirSync(METADATA_DIR)
	.filter((file) => file.endsWith('.json'))
	.sort()
	.at(-1);
if (newestList) {
	for (const plugin of JSON.parse(fs.readFileSync(join(METADATA_DIR, newestList), 'utf-8'))) {
		if (isBlocked(plugin)) ids.add(plugin.id);
	}
}

/** A day of download counts without the blocked plugins */
export function withoutBlocked<T>(counts: Record<string, T>): Record<string, T> {
	return Object.fromEntries(Object.entries(counts).filter(([id]) => !ids.has(id)));
}
