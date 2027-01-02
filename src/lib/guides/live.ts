/**
 * Short guides whose answer changes with the counts. The build works the numbers out every night, and
 * an agent writes one paragraph about them, which is kept apart in live-notes.json.
 *
 * - Every number in that paragraph is a token such as {{ai-assistance.to}}, filled in at each build, so
 *   it is never out of date.
 * - The words can go out of date, when another category takes the lead. So each paragraph is saved with
 *   what it rests on (`basis`), and it disappears by itself when that is no longer true, or after
 *   NOTE_DAYS. `npx tsx scripts/live-guides.ts facts` then says that it needs a new one.
 *
 * Imports here are relative because the script runs outside Vite.
 */
import { growthSteps, shareChanges, type CategoryGrowth, type GrowthWeeks } from '../category-growth';
import { toDay } from '../downloads/series';
import { refuseOwnNumbers } from '../subcategory-notes';

export const LIVE_GUIDE = 'fastest-growing-categories';
const NOTE_DAYS = 35;
/** The gains and losses at the ends of the list that a paragraph may talk about */
const TOLD = 2;

export interface LiveNote {
	/** The newest day in the counts when it was written */
	end: string;
	basis: string;
	text: string;
}

export interface CategoryRow {
	id: string;
	name: string;
	/** Part of all plugin downloads at both ends of the twelve months, from 0 to 1 */
	from: number;
	to: number;
	/** Downloads in the last 52 weeks for each one in the 52 before, with plugins that were new or left */
	times: number;
}

const YEAR = 52;
/** A week without a count is left out, never taken as zero */
function average(weeks: Array<number | null>) {
	const known = weeks.filter((value): value is number => value !== null);
	return known.reduce((sum, value) => sum + value, 0) / Math.max(1, known.length);
}

/** Each category's change in twelve months, the biggest gain of share first */
export function categoryRows(
	{ end, categories }: Pick<CategoryGrowth, 'end' | 'categories'>,
	weeks: GrowthWeeks
): CategoryRow[] {
	const names = new Map(categories.map(({ id, name }) => [id, name]));
	return shareChanges(growthSteps(weeks, end, 'year')).map(({ id, from, to }) => ({
		id,
		name: names.get(id) ?? id,
		from,
		to,
		times: average(weeks[id].slice(-YEAR)) / average(weeks[id].slice(-2 * YEAR, -YEAR))
	}));
}

export const timesText = (times: number) => `${times.toFixed(1)}×`;

/** One decimal below 10%, because 0.3% and 0.6% would otherwise both be "under 1%" */
export const partText = (share: number) => `${(100 * share).toFixed(share < 0.0995 ? 1 : 0)}%`;

/** The category whose own downloads grew most, which need not be the one that gained most share */
export const fastest = (rows: CategoryRow[]) =>
	rows.reduce((best, row) => (row.times > best.times ? row : best));

/** What a paragraph rests on: who leads by both measures, who gained next, and who lost
 * most share, with whether their own downloads still rose */
export const basisOf = (rows: CategoryRow[]) =>
	[
		...rows.slice(0, TOLD).map(({ id }) => `+${id}`),
		...rows.slice(-TOLD).map(({ id, times }) => `-${id}${times > 1 ? '↑' : '↓'}`),
		`*${fastest(rows).id}`
	].join(' ');

export function fillLiveNote(text: string, rows: CategoryRow[]): string {
	refuseOwnNumbers(text);
	const byId = new Map(rows.map((row) => [row.id, row]));
	for (const [, id] of text.matchAll(/\[\[([^\]]*)\]\]/g)) {
		if (!byId.has(id)) throw new Error(`${id} is not a category`);
	}
	return text.replace(/\{\{([^}]*)\}\}/g, (_, key: string) => {
		const [id, field] = key.split('.');
		const row = byId.get(id);
		if (!row) throw new Error(`{{${key}}} names no category`);
		if (field === 'from' || field === 'to') return partText(row[field]);
		if (field === 'times') return row.times.toFixed(1);
		throw new Error(`{{${key}}} is not known`);
	});
}

/** The paragraph with today's numbers, or null when what it says may no longer hold */
export function currentNote(note: LiveNote | undefined, rows: CategoryRow[], end: string): string | null {
	if (!note || note.basis !== basisOf(rows) || toDay(end) - toDay(note.end) >= NOTE_DAYS) return null;
	return fillLiveNote(note.text, rows);
}
