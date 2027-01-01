import fs from 'node:fs';
import type { ListedPlugin } from '$lib/custom-pages/example';

/** Every plugin with a page that is on Obsidian's list. Only for pages that are built once per deploy. */
export function listedPlugins(): ListedPlugin[] {
	return JSON.parse(fs.readFileSync('static/observatory/plugin-directory.json', 'utf-8')).plugins;
}
