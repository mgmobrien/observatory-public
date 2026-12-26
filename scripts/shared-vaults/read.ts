import fs from 'node:fs';
import { join } from 'node:path';
import { problemsOf, type VaultEntry, type VaultsFile } from '../../src/lib/shared-vaults';

const ENTRIES_DIR = 'src/lib/data/shared-vaults';
export const FOUND_FILE = 'src/lib/data/observatory-derived/shared-vaults.json';

/** The hand-written files, by the id of the vault. One with a mistake is left out and named. */
export function readEntries(): Record<string, VaultEntry> {
	const entries: Record<string, VaultEntry> = {};
	for (const file of fs.readdirSync(ENTRIES_DIR).sort()) {
		const id = file.replace(/\.json$/, '');
		try {
			const entry = JSON.parse(fs.readFileSync(join(ENTRIES_DIR, file), 'utf8'));
			const problems = problemsOf(id, entry);
			if (problems.length) throw new Error(problems.join('; '));
			entries[id] = entry;
		} catch (error) {
			console.log(`::warning::Left out the vault ${file}: ${(error as Error).message}`);
		}
	}
	return entries;
}

/** What was found inside them, or nothing before the first collection */
export const readFound = (): VaultsFile =>
	fs.existsSync(FOUND_FILE) ? JSON.parse(fs.readFileSync(FOUND_FILE, 'utf8')) : { vaults: {}, gone: [] };
