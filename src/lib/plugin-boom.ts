/**
 * What lies behind the growth in Obsidian plugins, month by month, for the page at /boom.
 *
 * The totals in src/lib/data/plugin-boom.json come from collect_plugin_boom.py. Imports here are
 * relative because the build script runs outside Vite.
 */

export type Monthly = Record<string, number>;

export interface BoomFile {
	collected: string;
	projects: Record<string, Monthly>;
	commits: Record<string, Monthly>;
	kit: { obsidian: Monthly };
}

export interface MonthSeries {
	id: string;
	name: string;
	/** One value for each month, or null when it is unknown or left out */
	values: Array<number | null>;
}

export interface BoomPageData {
	/** Finished months, such as 2026-11, oldest first */
	months: string[];
	projects: MonthSeries[];
	/** Months left out of a series because of a sudden jump */
	leftOut: Array<{ name: string; month: string }>;
	/** Share of the commits that credit an AI tool as co-author, from 0 to 1 */
	credited: Array<number | null>;
	/** The same for the last three months together and a year earlier, and the commits behind it */
	creditedNow: number | null;
	creditedBefore: number | null;
	commitCount: number;
	kit: Array<number | null>;
	/** Plugins first seen in Obsidian's list */
	listed: number[];
}

const PROJECT_NAMES: Record<string, string> = {
	obsidian: 'Obsidian',
	chrome: 'Chrome',
	wordpress: 'WordPress',
	vscode: 'VS Code',
	raycast: 'Raycast',
	neovim: 'Neovim'
};

/**
 * Shown together, because tools differ in whether they leave a credit, so their counts don't rank
 * them. Commits that credit two of them count twice: 4 of about 4,700 from July to November 2026.
 */
const CREDITS = ['claude', 'cursor', 'copilot', 'codex'];

/** A jump past this, from a month with enough projects, has so far meant one account uploading in bulk */
const JUMP = 2;
const ENOUGH = 100;

/** Months whose count is more than double the one before */
export function suspectMonths(values: Array<number | null>): number[] {
	return values.flatMap((value, i) => {
		const before = values[i - 1];
		return value != null && before != null && before >= ENOUGH && value > before * JUMP ? [i] : [];
	});
}

export function prepareBoom(file: BoomFile, firstSeen: string[]): BoomPageData {
	const months = Object.keys(file.projects.obsidian).sort();
	const line = (monthly: Monthly) => months.map((month): number | null => monthly[month] ?? null);

	const leftOut: BoomPageData['leftOut'] = [];
	const projects = Object.entries(PROJECT_NAMES).map(([id, name]) => {
		const values: Array<number | null> = line(file.projects[id]);
		for (const i of suspectMonths(values)) {
			values[i] = null;
			leftOut.push({ name, month: months[i] });
		}
		return { id, name, values };
	});

	const all = line(file.commits.all);
	const byTool = CREDITS.map((id) => line(file.commits[id]));
	const credits = months.map((_, i) =>
		byTool.some((values) => values[i] === null)
			? null
			: byTool.reduce((total, values) => total + values[i]!, 0)
	);
	const share = (from: number, to: number) => {
		const some = sumOf(credits.slice(from, to));
		const total = sumOf(all.slice(from, to));
		return some !== null && total ? some / total : null;
	};
	const end = months.length;

	const arrivals = new Map<string, number>();
	for (const date of firstSeen) {
		const month = date.slice(0, 7);
		arrivals.set(month, (arrivals.get(month) ?? 0) + 1);
	}

	return {
		months,
		projects,
		leftOut,
		credited: months.map((_, i) => share(i, i + 1)),
		creditedNow: end >= 3 ? share(end - 3, end) : null,
		creditedBefore: end >= 15 ? share(end - 15, end - 12) : null,
		commitCount: sumOf(all.slice(-3)) ?? 0,
		kit: line(file.kit.obsidian),
		listed: months.map((month) => arrivals.get(month) ?? 0)
	};
}

/** null when any value is unknown */
const sumOf = (values: Array<number | null>): number | null =>
	values.reduce<number | null>(
		(total, value) => (total === null || value === null ? null : total + value),
		0
	);

/** The last three months together against the same three a year earlier, or null without all six */
export function yearlyGrowth(values: Array<number | null>): number | null {
	const sum = (from: number, to: number) => {
		const part = values.slice(from, to);
		return part.length === 3 ? sumOf(part) : null;
	};
	const end = values.length;
	const now = sum(end - 3, end);
	const before = sum(end - 15, end - 12);
	return now !== null && before ? now / before : null;
}

/** 8.4 times, 3 times, 12 times */
export const times = (value: number) =>
	`${value < 9.95 ? value.toFixed(1).replace('.0', '') : Math.round(value)} times`;

/** The headline has no number while a month is left out, because then there is no fair comparison */
export const boomHeadline = (growth: number | null) =>
	growth === null
		? 'New Obsidian plugin projects, month by month'
		: `${times(growth)} as many new Obsidian plugin projects as a year ago`;
