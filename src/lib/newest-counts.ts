import type { PluginHistory } from './utils/plugin-history';

/** A plugin's newest entry in Obsidian's stats file */
export interface NewestCounts {
	/** Lifetime downloads, or null for the few entries that list versions without a total */
	total: number | null;
	/** When Obsidian last saw a release, in milliseconds */
	updated?: number;
	/** The day of the entry, when that isn't the newest day */
	last?: string;
	/** How many versions the entry lists */
	versions: number;
	/** [version, day we first saw it, downloads] of the ten highest */
	highest: Array<[string, string, number]>;
}

/**
 * src/lib/data/observatory-derived/newest-counts.json: what the build needs from Obsidian's daily
 * counts and doesn't find in static/observatory/plugin-history/. The nightly update writes it, so
 * the build works without the daily counts themselves, which are over 2 GB.
 */
export interface NewestCountsFile {
	/** Every day we have counts for */
	dates: string[];
	plugins: Record<string, NewestCounts>;
	/** The counts of plugins that only get a notice, which plugin-history/ leaves out */
	blocked: Record<string, Pick<PluginHistory, 'start' | 'counts' | 'left'>>;
}
