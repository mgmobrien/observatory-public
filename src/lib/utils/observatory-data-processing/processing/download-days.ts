/**
 * Reads the counts of some days in a row, for process-newest-counts.ts.
 *
 * Most entries only repeat the versions of the day before with higher counts. KeptVersions gives the
 * same answer without those, so they are left out here: what is sent back is each day's total, and
 * the entries around every change of versions.
 */
import fs from 'fs';
import { parentPort, workerData } from 'worker_threads';

export type DownloadsEntry = Record<string, number>;
export type DownloadsFile = Record<string, DownloadsEntry>;

export interface DaysInput {
	/** Oldest first */
	files: string[];
	ids: Set<string>;
}

export interface PluginDays {
	/** Index in `files` of each day the plugin is in, and its total then. NaN where it has none. */
	days: Int32Array;
	totals: Float64Array;
	/** Entries to follow the versions with, by index in `days`. Always has the first and the last. */
	entries: Map<number, DownloadsEntry>;
}

/** Whether both list the same versions in the same order. When in doubt, no. */
function sameVersions(a: DownloadsEntry, b: DownloadsEntry): boolean {
	const [ofA, ofB] = [Object.keys(a), Object.keys(b)];
	if (ofA.length !== ofB.length) return false;
	return ofA.every((key, i) => key === ofB[i] && typeof a[key] === 'number' && typeof b[key] === 'number');
}

export function readDays({ files, ids }: DaysInput): Map<string, PluginDays> {
	const plugins = new Map<
		string,
		{ days: number[]; totals: number[]; entries: PluginDays['entries']; last: DownloadsEntry }
	>();
	files.forEach((file, day) => {
		const counts: DownloadsFile = JSON.parse(fs.readFileSync(file, 'utf-8'));
		for (const id in counts) {
			if (!ids.has(id)) continue;
			const entry = counts[id];
			let plugin = plugins.get(id);
			if (!plugin) {
				plugin = { days: [], totals: [], entries: new Map([[0, entry]]), last: entry };
				plugins.set(id, plugin);
			} else if (!sameVersions(plugin.last, entry)) {
				plugin.entries.set(plugin.days.length - 1, plugin.last);
				plugin.entries.set(plugin.days.length, entry);
			}
			plugin.days.push(day);
			plugin.totals.push(entry.downloads ?? NaN);
			plugin.last = entry;
		}
	});
	return new Map(
		Array.from(plugins, ([id, { days, totals, entries, last }]) => [
			id,
			{
				days: Int32Array.from(days),
				totals: Float64Array.from(totals),
				entries: entries.set(days.length - 1, last)
			}
		])
	);
}

if (parentPort) parentPort.postMessage(readDays(workerData));
