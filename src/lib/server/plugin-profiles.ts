/**
 * Reads our own write-ups from src/lib/data/plugin-profiles, one file per plugin.
 *
 * Imports here are relative because the data scripts run outside Vite.
 */
import fs from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import type { PluginProfile } from '../plugin-profile';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../data/plugin-profiles');

/** The ids that have a write-up, so that a lookup never builds a path from an unknown name */
const ids = new Set(
	fs
		.readdirSync(DIR)
		.filter((file) => file.endsWith('.json'))
		.map((file) => file.slice(0, -'.json'.length))
);
const read = new Map<string, PluginProfile>();

export function readProfile(id: string): PluginProfile | undefined {
	if (!ids.has(id)) return undefined;
	let profile = read.get(id);
	if (!profile) {
		profile = JSON.parse(fs.readFileSync(join(DIR, `${id}.json`), 'utf-8')) as PluginProfile;
		read.set(id, profile);
	}
	return profile;
}

/** Our own description of a plugin, or its maker's until it has been written up */
export const describe = (id: string, makers: string | undefined): string =>
	readProfile(id)?.description ?? makers ?? '';

/** Puts our own descriptions in place of the makers', in records that are keyed by plugin id */
export function describeAll(records: Record<string, { description?: string }>) {
	for (const [id, record] of Object.entries(records)) {
		record.description = describe(id, record.description);
	}
}
