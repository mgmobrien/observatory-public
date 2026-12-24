/**
 * Storage format for plugin download history: static/observatory/plugin-history/<category>.json
 *
 * Downloads are recorded per plugin per day, so each plugin stores one series rather than
 * repeating it for every version. Versions keep only the day they first appeared.
 *
 *   dates    every collection day, shared by all plugins in the file
 *   start    index in `dates` of the plugin's first count
 *   counts   total downloads on that day, then the change on each following day
 *            (null where the plugin was missing from that day's data)
 *   left     [index in `counts`, downloads] for each day on which versions left the counts.
 *            Negative where they came back. Left out when it never happened.
 */
export interface PluginHistory {
	birthdate?: string;
	/** [version, first seen date], oldest first */
	versions: Array<[string, string]>;
	start: number;
	counts: Array<number | null>;
	left?: Array<[number, number]>;
}

export interface PluginHistoryFile {
	dates: string[];
	plugins: Record<string, PluginHistory>;
}

export interface DownloadPoint {
	date: string;
	/** The total that Obsidian reported */
	count: number;
	/** Downloads of versions that Obsidian no longer counts by that day. Left out when there are none. */
	kept?: number;
}

/** Everything downloaded by that day, also of versions that Obsidian no longer counts */
export const withKept = ({ count, kept = 0 }: Pick<DownloadPoint, 'count' | 'kept'>) => count + kept;

/**
 * Follows one plugin's versions from day to day and keeps the last count of each one that leaves
 * Obsidian's counts, because its downloads did happen. A version whose own count goes down is a
 * correction, and nothing is kept for it.
 */
export class KeptVersions {
	private last = new Map<string, number>();
	private gone = new Map<string, number>();
	total = 0;

	/** Takes the plugin's entry for the next day it has one, and returns the downloads kept by then */
	next(entry: Record<string, unknown>): number {
		const now = new Map<string, number>();
		for (const [version, count] of Object.entries(entry)) {
			if (version === 'downloads' || version === 'updated' || typeof count !== 'number') continue;
			now.set(version, count);
			const kept = this.gone.get(version);
			if (kept === undefined || this.last.has(version)) continue;
			// Back again. If its count started over, the downloads from before are still missing.
			const back = Math.min(kept, count);
			this.total -= back;
			if (back === kept) this.gone.delete(version);
			else this.gone.set(version, kept - back);
		}
		for (const [version, count] of this.last) {
			if (now.has(version) || !count) continue;
			this.gone.set(version, (this.gone.get(version) ?? 0) + count);
			this.total += count;
		}
		this.last = now;
		return this.total;
	}
}

export interface VersionHistory {
	version: string;
	firstSeen: string;
	endDate: string | null;
	parsed: { full: string; major: string; sequence: string };
	downloads: DownloadPoint[];
}

/** Oldest first. Versions that appeared on the same day are stored in no particular order. */
export const sortVersions = (versions: PluginHistory['versions']) =>
	[...versions].sort(
		([a, aDate], [b, bDate]) =>
			aDate.localeCompare(bDate) || compareVersions(a, b)
	);

/**
 * By number, because Obsidian drops and restores old versions in its stats, so an old version
 * can be the last one to appear. Entries that are not version numbers (e.g. "build/main.js")
 * sort lowest.
 */
export function compareVersions(a: string, b: string): number {
	const [aMatch, bMatch] = [a, b].map((v) => v.match(/^v?(\d+(?:\.\d+)*)(.*)$/));
	if (!aMatch || !bMatch) return Number(!!aMatch) - Number(!!bMatch) || a.localeCompare(b);
	const [aParts, bParts] = [aMatch, bMatch].map((m) => m[1].split('.').map(Number));
	for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
		const difference = (aParts[i] ?? 0) - (bParts[i] ?? 0);
		if (difference) return difference;
	}
	// 1.0.0-beta comes before 1.0.0
	return (
		Number(!aMatch[2]) - Number(!bMatch[2]) ||
		aMatch[2].localeCompare(bMatch[2], 'en', { numeric: true })
	);
}

/**
 * The versions that were new when they appeared, oldest first. One that is lower than a version
 * seen before is an old release that has come back into the counts.
 */
export function newReleases(versions: PluginHistory['versions']): PluginHistory['versions'] {
	// Some plugins number versions by year, and may stop, as in 2025.01.16 and then 26.12.17
	const byYear = (version: string) => /^v?(19|20)\d\d\./.test(version);
	let highest: string | null = null;
	return sortVersions(versions).filter(([version]) => {
		const renumbered = highest !== null && byYear(highest) && !byYear(version);
		if (highest !== null && !renumbered && compareVersions(version, highest) <= 0) return false;
		highest = version;
		return true;
	});
}

/**
 * Whether the last of `newReleases` is really the latest. When lower versions appeared on later
 * days, they can be old ones coming back, or real releases after one stray high number.
 */
export function latestIsClear(versions: PluginHistory['versions']): boolean {
	const last = newReleases(versions).at(-1);
	return last !== undefined && versions.every(([, date]) => date <= last[1]);
}

/** Turns daily totals into a starting total followed by daily changes. */
export function encodeCounts(totals: Array<number | null>): Array<number | null> {
	let previous = 0;
	return totals.map((total) => {
		if (total === null) return null;
		const change = total - previous;
		previous = total;
		return change;
	});
}

/** Returns the plugin's total for each day it has data, and what versions no longer counted had. */
export function decodeDownloads(
	dates: string[],
	history: Pick<PluginHistory, 'start' | 'counts' | 'left'> | undefined
): DownloadPoint[] {
	if (!history) return [];

	const points: DownloadPoint[] = [];
	const left = new Map(history.left);
	let total = 0;
	let kept = 0;
	history.counts.forEach((change, i) => {
		if (change === null) return;
		total += change;
		kept += left.get(i) ?? 0;
		points.push({ date: dates[history.start + i], count: total, ...(kept && { kept }) });
	});
	return points;
}

function parseVersion(version: string, date: string) {
	const parsed = version.match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:-.*)?$/);
	return {
		full: version,
		major: parsed ? `${parsed[1]}.${parsed[2]}` : version,
		sequence: date
	};
}

/**
 * Splits a plugin's downloads by version. Each version runs until the day the next one
 * appeared, inclusive, so neighbouring lines meet on the chart.
 */
export function decodeVersions(dates: string[], history: PluginHistory): VersionHistory[] {
	const downloads = decodeDownloads(dates, history);

	return history.versions.map(([version, firstSeen], i) => {
		const endDate = history.versions[i + 1]?.[1] ?? null;
		return {
			version,
			firstSeen,
			endDate,
			parsed: parseVersion(version, firstSeen),
			downloads: downloads.filter(
				({ date }) => date >= firstSeen && (endDate === null || date <= endDate)
			)
		};
	});
}

/** One plugin per line, so the daily commit only touches the lines that changed. */
export function serializeHistoryFile({ dates, plugins }: PluginHistoryFile): string {
	const lines = Object.entries(plugins).map(
		([id, history]) => `${JSON.stringify(id)}:${JSON.stringify(history)}`
	);
	return `{"dates":${JSON.stringify(dates)},\n"plugins":{\n${lines.join(',\n')}\n}}\n`;
}
