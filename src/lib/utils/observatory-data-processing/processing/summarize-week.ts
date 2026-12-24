// Imports are relative because the processing scripts run outside Vite.
import type { ThisWeek } from '../../../this-week';
import { buildSeries } from '../../../downloads/series';

const DAY = 24 * 60 * 60 * 1000;
const ARRIVALS = 2;
const CLIMBING = 2;
/** Small plugins jump by large percentages every week, so only compare widely downloaded ones */
const CLIMBING_MIN_DOWNLOADS = 5000;

type Downloads = Record<string, { downloads?: number | null } | null>;

interface Input {
	/** Every collection day, oldest first */
	dates: string[];
	firstSeen: Map<string, string>;
	/** The plugins to name */
	directory: Array<{ id: string; name: string; description: string }>;
	readDownloads: (date: string) => Downloads;
	/** Ids in Obsidian's plugin list on a day, or null without a copy from that day */
	readListed: (date: string) => string[] | null;
}

function addDays(date: string, days: number): string {
	const result = new Date(`${date}T00:00:00Z`);
	result.setUTCDate(result.getUTCDate() + days);
	return result.toISOString().slice(0, 10);
}

export function summarizeWeek({
	dates,
	firstSeen,
	directory,
	readDownloads,
	readListed
}: Input): ThisWeek {
	const end = dates[dates.length - 1];
	const collected = new Set(dates);
	const countAt = (snapshot: Downloads, id: string) => snapshot[id]?.downloads ?? null;

	const addedOn = new Map<string, number>();
	for (const date of firstSeen.values()) addedOn.set(date, (addedOn.get(date) ?? 0) + 1);

	// Every plugin that existed on the first day looks new on it, so that day is left out
	const weekCount = Math.max(1, Math.floor((Date.parse(end) - Date.parse(dates[0])) / (7 * DAY)));
	const weeks = Array.from({ length: weekCount }, (_, i) => {
		const weekEnd = addDays(end, -7 * (weekCount - 1 - i));
		const days = Array.from({ length: 7 }, (_, day) => addDays(weekEnd, -day));
		return {
			end: weekEnd,
			added: days.some((day) => collected.has(day))
				? days.reduce((sum, day) => sum + (addedOn.get(day) ?? 0), 0)
				: null
		};
	});

	const recent = Array.from({ length: 15 }, (_, i) => addDays(end, i - 14))
		.filter((date) => collected.has(date))
		.map((date) => ({ date, counts: readDownloads(date) }));
	const now = recent[recent.length - 1].counts;
	const start = addDays(end, -6);
	const weekAgo = addDays(end, -7);

	// Some plugins join with thousands of earlier downloads, so their first total is a starting point
	const firstDays = new Map(
		recent.filter(({ date }) => date >= start).map(({ date, counts }) => [date, counts])
	);
	const arrivals = directory
		.flatMap(({ id, name, description }) => {
			const firstDay = firstDays.get(firstSeen.get(id) ?? '');
			const first = firstDay ? countAt(firstDay, id) : null;
			const current = countAt(now, id);
			if (first === null || current === null || current <= first) return [];
			return [{ id, name, description, downloads: current - first }];
		})
		.sort((a, b) => b.downloads - a.downloads)
		.slice(0, ARRIVALS);

	// A plugin that wasn't counted on every day of both weeks is left out, because the week after a
	// missed day looks like a rise
	const climbing = directory
		.flatMap(({ id, name, description }) => {
			if (recent.length < 15 || (countAt(now, id) ?? 0) < CLIMBING_MIN_DOWNLOADS) return [];
			const counts = recent.flatMap(({ date, counts }) => {
				const count = countAt(counts, id);
				return count === null ? [] : [{ date, count }];
			});
			const compared = counts.length === 15 && buildSeries(counts)?.compared.week;
			if (!compared || compared.skipped) return [];
			return [{ id, name, description, downloads: compared.value, previous: compared.previous }];
		})
		.filter(
			({ downloads, previous }) =>
				downloads >= CLIMBING_MIN_DOWNLOADS && previous > 0 && downloads > previous
		)
		.sort((a, b) => b.downloads / b.previous - a.downloads / a.previous)
		.slice(0, CLIMBING);

	return {
		start,
		end,
		weeks,
		left: countLeft(readListed(weekAgo), readListed(end)),
		arrivals,
		climbing
	};
}

function countLeft(before: string[] | null, now: string[] | null): number | null {
	if (!before || !now) return null;
	const listed = new Set(now);
	return before.filter((id) => !listed.has(id)).length;
}
