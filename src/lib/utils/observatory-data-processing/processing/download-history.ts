import fs from 'fs';
import { join } from 'path';

/**
 * Obsidian's stats file holds each plugin's lifetime download total, and plugins sometimes
 * drop out of it for a few days and then return. A missing entry means "unknown", never
 * zero: reading it as zero makes the lifetime total look like one day's downloads when the
 * plugin comes back.
 */

export type DownloadStats = Record<string, { downloads?: number; [key: string]: unknown }>;

export interface DownloadDay {
	date: string;
	data: DownloadStats;
}

export interface DownloadHistory {
	/** Last known lifetime total per plugin, even if it is missing from the latest file. */
	totals: Map<string, number>;
	/** Downloads per plugin for each reported date. Plugins with none are left out. */
	daily: Map<string, Map<string, number>>;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function dayNumber(date: string): number {
	return Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY;
}

function dateFromDayNumber(day: number): string {
	return new Date(day * MS_PER_DAY).toISOString().split('T')[0];
}

export function listDownloadDates(downloadsDir: string): string[] {
	return fs
		.readdirSync(downloadsDir)
		.filter((file) => file.endsWith('.json'))
		.map((file) => file.replace('downloads-', '').replace('.json', ''))
		.sort();
}

/** Reads one file at a time, because the full set is more than 1 GB. */
export function* readDownloadDays(downloadsDir: string, dates: string[]): Generator<DownloadDay> {
	for (const date of dates) {
		const file = join(downloadsDir, `downloads-${date}.json`);
		yield { date, data: JSON.parse(fs.readFileSync(file, 'utf-8')) };
	}
}

/**
 * Turns lifetime totals into downloads per day for `reportDates`.
 *
 * - Growth across a gap is spread evenly over the days it covers. A day with no stats file
 *   at all has no report date, so its share is left out instead of inflating the next day.
 * - A plugin's first ever total is a baseline, since it can include earlier downloads.
 * - A total that shrinks counts as no downloads.
 *
 * `days` must be in date order and start early enough to include the last total before any
 * gap that reaches into `reportDates`.
 */
export function buildDownloadHistory(
	days: Iterable<DownloadDay>,
	pluginIds: Set<string>,
	reportDates: string[]
): DownloadHistory {
	const daily = new Map(reportDates.map((date) => [date, new Map<string, number>()]));
	const lastSeen = new Map<string, { day: number; total: number }>();

	for (const { date, data } of days) {
		const day = dayNumber(date);

		for (const [pluginId, stats] of Object.entries(data)) {
			const total = stats?.downloads;
			if (!pluginIds.has(pluginId) || typeof total !== 'number') continue;

			const previous = lastSeen.get(pluginId);
			lastSeen.set(pluginId, { day, total });
			if (!previous || total <= previous.total) continue;

			const growth = total - previous.total;
			const span = day - previous.day;
			for (let i = 1; i <= span; i++) {
				// Whole numbers that still add up to the full growth
				const share = Math.floor((growth * i) / span) - Math.floor((growth * (i - 1)) / span);
				if (share > 0) daily.get(dateFromDayNumber(previous.day + i))?.set(pluginId, share);
			}
		}
	}

	return {
		totals: new Map([...lastSeen].map(([pluginId, { total }]) => [pluginId, total])),
		daily
	};
}

/**
 * Lifetime totals for one plugin on every date. Gaps are filled on a straight line, dates
 * after the last known total repeat it, and dates before the first one are 0.
 */
export function fillTotals(
	dates: string[],
	totals: (number | undefined)[]
): { date: string; downloads: number }[] {
	const points = dates.map((date, i) => ({ date, downloads: totals[i] ?? 0 }));
	let previous = -1;

	totals.forEach((total, i) => {
		if (total === undefined) {
			if (previous >= 0) points[i].downloads = totals[previous]!;
			return;
		}
		if (previous >= 0) {
			const start = dayNumber(dates[previous]);
			const span = dayNumber(dates[i]) - start;
			const growth = total - totals[previous]!;
			for (let j = previous + 1; j < i; j++) {
				const elapsed = dayNumber(dates[j]) - start;
				points[j].downloads = Math.round(totals[previous]! + (growth * elapsed) / span);
			}
		}
		previous = i;
	});

	return points;
}
