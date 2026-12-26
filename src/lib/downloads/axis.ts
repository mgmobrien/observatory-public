import type { TipText } from './pointing';
import { toDate, toDay } from './series';

const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', {
	notation: 'compact',
	maximumFractionDigits: 1
});

/**
 * "31 million", for a sum of so many plugins that part of it is an estimate, where the last digits
 * would promise more than anyone knows.
 */
export function formatAbout(value: number): string {
	const [size, word] = value >= 999_500 ? [1e6, ' million'] : [1, ''];
	return `${Number((value / size).toPrecision(value / size >= 100 ? 3 : 2)).toLocaleString('en-US')}${word}`;
}

export const formatCount = (value: number) => number.format(value);
const rounded = new Intl.NumberFormat('en-US', {
	notation: 'compact',
	maximumFractionDigits: 0
});
/** Without decimals, for a list where a bar shows the difference between 1.5M and 2.4M */
export const formatRounded = (value: number) => rounded.format(value);
export const formatCompact = (value: number) => (value < 10_000 ? number : compact).format(value);

export function formatDate(date: string, options: Intl.DateTimeFormatOptions): string {
	return new Date(date).toLocaleDateString('en-US', {
		...options,
		timeZone: 'UTC'
	});
}
export const longDate = (date: string) =>
	formatDate(date, { month: 'long', day: 'numeric', year: 'numeric' });
export const shortDate = (date: string) =>
	formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' });

const downloadsText = (value: number | null) =>
	value === null ? 'No count' : `${formatCount(value)} download${value === 1 ? '' : 's'}`;

/** What a small weekly chart says about a week. `ago` counts back from the week that ends on `end`. */
export const describeWeek = (value: number | null, end: string, ago: number): TipText => ({
	value: downloadsText(value),
	note: `Week to ${shortDate(toDate(toDay(end) - 7 * ago))}`
});

/** The same for one day */
export const describeDay = (value: number | null, date: string): TipText => ({
	value: downloadsText(value),
	note: shortDate(date)
});

/** Two to four round values from zero up to `max` */
export function valueTicks(max: number, smallestStep = 1): number[] {
	const power = 10 ** Math.floor(Math.log10(Math.max(max, smallestStep)));
	const step = [0.25, 0.5, 1, 2, 2.5, 5].map((n) => n * power).find((s) => max / s < 5) ?? power;
	const size = Math.max(smallestStep, step);
	return Array.from({ length: Math.floor(max / size) }, (_, i) => +(size * (i + 1)).toPrecision(6));
}

export interface DateTick {
	date: string;
	label: string;
}

/** At most seven dates that fall on natural boundaries: days, weeks, months or years */
export function dateTicks(from: string, to: string): DateTick[] {
	const start = toDay(from);
	const end = toDay(to);
	const span = end - start;

	if (span <= 70) {
		const step = span <= 7 ? 1 : span <= 14 ? 3 : span <= 45 ? 7 : 14;
		const ticks: DateTick[] = [];
		for (let day = end; day >= start; day -= step) {
			const date = toDate(day);
			ticks.unshift({
				date,
				label: formatDate(date, { month: 'short', day: 'numeric' })
			});
		}
		return ticks;
	}

	const months = [1, 3, 6, 12].find((n) => span / 30.4 / n <= 6.9) ?? 12;
	const ticks: DateTick[] = [];
	const cursor = new Date(from);
	cursor.setUTCDate(1);
	for (; cursor.getTime() <= Date.parse(to); cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
		if (cursor.getUTCMonth() % months !== 0) continue;
		const date = cursor.toISOString().slice(0, 10);
		if (date < from) continue;
		const january = cursor.getUTCMonth() === 0;
		ticks.push({
			date,
			label:
				months === 12
					? formatDate(date, { year: 'numeric' })
					: formatDate(date, january ? { month: 'short', year: 'numeric' } : { month: 'short' })
		});
	}
	return ticks;
}
