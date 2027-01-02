/**
 * The ways to arrange the plugins in the picture at the top of /plugins, without any drawing.
 *
 * Every arrangement gives each plugin a place from 0 to 1, from left to right and from the bottom
 * up. A view is the part of that square that fills the picture, so zooming only changes the view.
 *
 * Imports here are relative because the build script and the tests run outside Vite.
 */
import { formatCompact, formatCount, formatDate, longDate } from './axis';
import type { SkyMore } from './sky';

export type Arrangement = 'arrival' | 'category' | 'updated' | 'stars' | 'versions';

export interface View {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}
export const FULL: View = { x0: 0, x1: 1, y0: 0, y1: 1 };

/** A label below the picture. A click on it zooms to the part from `x0` to `x1`. */
export interface Span {
	/** Where the label stands */
	x: number;
	label: string;
	/** Stands in for the label where that has no room */
	short?: string;
	x0: number;
	x1: number;
	/** What the plugins in it have in common, after "plugins" */
	what: string;
	/** Set for a part that can't be opened, because there is nothing smaller in it */
	plain?: boolean;
	green?: boolean;
	/** The first and last year in it, for the parts that are years */
	year?: [string, string];
}

/** The cluster of a category, where `r` is a share of the picture's width and `ry` of its height */
export interface Cluster {
	id: string;
	name: string;
	count: number;
	x: number;
	y: number;
	r: number;
	ry: number;
}

const DAY = 24;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Room for each plugin in its cluster, more for the largest dots */
const roomOf = (height: number) => 1 + 16 * Math.max(0, height) ** 5;

/**
 * One round cluster for each category. The most downloaded plugin is in the middle, and the others
 * follow it outward in the order of their downloads. `aspect` is the picture's width by its height.
 */
export function clusters(
	{ categories, category }: SkyMore,
	heights: number[],
	aspect: number
): { x: Float32Array; y: Float32Array; clusters: Cluster[] } {
	const groups = categories.map((about, i) => ({ ...about, i, members: [] as number[], r: 0, x: 0, y: 0 }));
	category.forEach((of, at) => groups[of].members.push(at));
	const filled = groups.filter(({ members }) => members.length);
	const x = new Float32Array(category.length);
	const y = new Float32Array(category.length);
	for (const group of filled) {
		group.members.sort((a, b) => heights[b] - heights[a] || a - b);
		let room = 0;
		group.members.forEach((at, rank) => {
			const own = roomOf(heights[at]);
			const out = rank ? Math.sqrt(room + own / 2) : 0;
			room += own;
			x[at] = out * Math.cos(rank * GOLDEN);
			y[at] = out * Math.sin(rank * GOLDEN);
		});
		group.r = Math.sqrt(room);
	}
	// From the largest on, each takes the free place closest to the middle
	const placed: typeof filled = [];
	for (const group of [...filled].sort((a, b) => b.r - a.r)) {
		for (let step = 0; ; step++) {
			const out = 2 * Math.sqrt(step);
			group.x = out * Math.cos(step * GOLDEN) * Math.sqrt(aspect);
			group.y = (out * Math.sin(step * GOLDEN)) / Math.sqrt(aspect);
			if (placed.every((other) => Math.hypot(group.x - other.x, group.y - other.y) > group.r + other.r + 9))
				break;
		}
		placed.push(group);
	}
	const [left, right] = [Math.min(...placed.map((g) => g.x - g.r)), Math.max(...placed.map((g) => g.x + g.r))];
	const [low, high] = [Math.min(...placed.map((g) => g.y - g.r)), Math.max(...placed.map((g) => g.y + g.r))];
	// The same scale in both directions, so that a cluster is round
	const tall = Math.max(high - low, (right - left) / aspect);
	const wide = tall * aspect;
	const toX = (value: number) => 0.5 + (value - (left + right) / 2) / wide;
	const toY = (value: number) => 0.5 + (value - (low + high) / 2) / tall;
	for (const group of filled) {
		for (const at of group.members) {
			x[at] = toX(group.x + x[at]);
			y[at] = toY(group.y + y[at]);
		}
	}
	return {
		x,
		y,
		clusters: placed.map(({ id, name, members, r, x, y }) => ({
			id,
			name,
			count: members.length,
			x: toX(x),
			y: toY(y),
			r: r / wide,
			ry: r / tall
		}))
	};
}

const arrivalX = (at: number, count: number) => at / Math.max(1, count - 1);

interface Scale {
	x: (value: number) => number;
	/** The border between a value and the ones before it */
	edge: (value: number) => number;
}

/** Each step to the right multiplies the number */
function growing(values: Array<number | null>, from: 0 | 1): Scale {
	const top = Math.max(2, ...values.map((value) => value ?? 0));
	const x = (value: number) => Math.log(value + 1 - from) / Math.log(top + 1 - from);
	return { x, edge: (value) => x(value - 0.5) };
}
/** The newest on the right. A step to the left multiplies the time that has passed. */
function passing(hours: number[]): Scale {
	const top = Math.log(1 + Math.max(...hours) / DAY);
	const x = (days: number) => 1 - Math.log(1 + days) / top;
	return { x, edge: x };
}

export const scaleOf = (arrangement: Arrangement, more: SkyMore): Scale =>
	arrangement === 'updated'
		? passing(more.updated)
		: arrangement === 'stars'
			? growing(more.stars, 0)
			: growing(more.versions, 1);

/** Where each plugin stands from left to right, or NaN when that is unknown */
export function across(arrangement: Arrangement, count: number, more: SkyMore | null): Float32Array {
	if (arrangement === 'arrival' || !more) return Float32Array.from({ length: count }, (_, at) => arrivalX(at, count));
	const { x } = scaleOf(arrangement, more);
	if (arrangement === 'updated') return Float32Array.from(more.updated, (hours) => x(hours / DAY));
	return Float32Array.from(arrangement === 'stars' ? more.stars : more.versions, (value) =>
		value === null ? NaN : x(value)
	);
}

interface Arrivals {
	count: number;
	reviewed: number;
	reviewDate: string;
	years: Array<{ year: string; at: number }>;
	/** Day each plugin arrived, once known */
	arrived: string[] | null;
}

function cut(count: number, starts: Array<Pick<Span, 'label' | 'short' | 'what' | 'plain' | 'green' | 'year'> & { at: number }>): Span[] {
	return starts.map(({ at, ...rest }, i) => ({
		...rest,
		x: arrivalX(at, count),
		x0: arrivalX(at - 0.5, count),
		x1: arrivalX((starts[i + 1]?.at ?? count) - 0.5, count)
	}));
}

/** The years in which plugins arrived, then the months, and last the days */
export function arrivalLevels({ count, reviewed, reviewDate, years, arrived }: Arrivals): Span[][] {
	const wide = cut(
		count,
		[
			// A year that began after the review date lies in the green part, which runs to today
			...years.filter(({ at }) => at < reviewed).map(({ year, at }) => ({
				at,
				label: year,
				year: [year, year] as [string, string],
				what:
					year === reviewDate.slice(0, 4)
						? `arrived in ${year} before ${formatDate(reviewDate, { month: 'long', day: 'numeric' })}`
						: `arrived in ${year}`
			})),
			...(reviewed < count
				? [
						{
							at: reviewed,
							label: `Since ${longDate(reviewDate)}`,
							what: `arrived since ${longDate(reviewDate)}`,
							green: true
						}
					]
				: [])
		].sort((a, b) => a.at - b.at)
	);
	if (!arrived) return [wide];
	const starts = (length: number) =>
		arrived.flatMap((day, at) => (at === 0 || day.slice(0, length) !== arrived[at - 1].slice(0, length) ? [at] : []));
	const months = starts(7).map((at, i, all) => ({
		at,
		// The first month of a year says which year it is, because the picture can slide from one to the next
		label: formatDate(
			arrived[at],
			i && arrived[all[i - 1]].slice(0, 4) === arrived[at].slice(0, 4)
				? { month: 'short' }
				: { month: 'short', year: 'numeric' }
		),
		short: formatDate(arrived[at], { month: 'short' }),
		what: `arrived in ${formatDate(arrived[at], { month: 'long', year: 'numeric' })}`
	}));
	const days = starts(10).map((at) => ({
		at,
		label: formatDate(arrived[at], { month: 'short', day: 'numeric' }),
		what: `arrived on ${longDate(arrived[at])}`
	}));
	return [wide, cut(count, months), cut(count, days)];
}

const isIn = (span: Span, view: View) => span.x1 > view.x0 + 1e-6 && span.x0 < view.x1 - 1e-6;

/**
 * The smallest parts that a view has room for, `most` of them, or else ones that at least divide
 * it, so that there is always a smaller part to open
 */
export function levelIn(levels: Span[][], view: View, most: number): Span[] {
	if (isFull(view)) return levels[0];
	const inside = levels.map((spans) => spans.filter((span) => isIn(span, view)).length);
	for (let level = levels.length - 1; level > 0; level--)
		if (inside[level] > 1 && inside[level] <= most) return levels[level];
	return levels[inside.findIndex((number) => number > 1)] ?? levels[levels.length - 1];
}

/** The smallest part that holds a view and is clearly larger, to zoom out to */
export function around(levels: Span[][], view: View): { parts: Span[]; at: number } | null {
	const size = view.x1 - view.x0;
	for (const parts of [...levels].reverse()) {
		const at = parts.findIndex(
			({ x0, x1 }) => x0 <= view.x0 + 0.02 * size && x1 >= view.x1 - 0.02 * size && x1 - x0 > 1.4 * size
		);
		if (at >= 0) return { parts, at };
	}
	return null;
}

/**
 * Years too close together for a label each share one, such as 2020–22, so that every year can be
 * opened. `leftOf` says where a place is in pixels and `widthOf` how wide a label is.
 */
export function joinYears(spans: Span[], leftOf: (x: number) => number, widthOf: (label: string) => number): Span[] {
	const joined: Span[] = [];
	const join = (a: Span, b: Span): Span => {
		const [first, last] = [a.year![0], b.year![1]];
		// The day the green part begins, without its year, which a part that was joined before has too
		const until = b.what.match(/ before (\w+ \d+)/)?.[1];
		return {
			...a,
			x1: b.x1,
			year: [first, last],
			label: `${first}–${last.slice(2)}`,
			what: !until
				? `arrived from ${first} to ${last}`
				: a.x0 <= 0
					? `arrived before ${until}, ${last}`
					: `arrived from ${first} on, but before ${until}, ${last}`
		};
	};
	const isCrowded = (span: Span, next: Span) => leftOf(next.x) - leftOf(span.x) < widthOf(span.label) + 2;
	for (const span of spans) {
		joined.push(span);
		// Joining makes a label longer, so the ones before it may have to join as well
		for (let last = joined.length - 1; last > 0 && isCrowded(joined[last - 1], joined[last]); last = joined.length - 1) {
			if (joined[last].year) joined.splice(last - 1, 2, join(joined[last - 1], joined[last]));
			// The green part stays on its own, and the years before it join instead
			else if (last > 1) joined.splice(last - 2, 2, join(joined[last - 2], joined[last - 1]));
			else break;
		}
	}
	return joined;
}

const AGES: Array<[days: number, name: string]> = [
	[1826, '5 years'],
	[1461, '4 years'],
	[1096, '3 years'],
	[731, '2 years'],
	[365, '1 year'],
	[182, '6 months'],
	[91, '3 months'],
	[30, '1 month'],
	[7, '1 week'],
	[1, '1 day']
];

const counted = (value: number, one: string) => `${formatCount(value)} ${one}${value === 1 ? '' : 's'}`;

/** The round numbers below the other arrangements, more of them in a closer view */
export function valueSpans(arrangement: 'updated' | 'stars' | 'versions', more: SkyMore, view: View): Span[] {
	const { x, edge } = scaleOf(arrangement, more);
	if (arrangement === 'updated') {
		const oldest = Math.max(...more.updated) / DAY;
		const ages = AGES.filter(([days]) => days < oldest);
		return [
			...(ages.length ? [{ x: 0, label: 'Older', x0: 0, x1: x(ages[0][0]), what: `got their latest version more than ${ages[0][1]} ago` }] : []),
			...ages.map(([days, name], i) => ({
				x: x(days),
				label: `${name} ago`,
				x0: x(days),
				x1: i + 1 < ages.length ? x(ages[i + 1][0]) : 1.001,
				what:
					i + 1 < ages.length
						? `got their latest version between ${name} and ${ages[i + 1][1]} ago`
						: 'got their latest version in the last day'
			}))
		];
	}
	const values = arrangement === 'stars' ? more.stars : more.versions;
	const top = Math.max(...values.map((value) => value ?? 0));
	const unit = arrangement === 'stars' ? 'star' : 'version';
	const powers = [1, 10, 100, 1000, 10_000, 100_000];
	const steps = [
		...(arrangement === 'stars' ? [0] : []),
		...powers.flatMap((power) => [power, 2 * power, 5 * power])
	].filter((value) => value <= top);
	const coarse = arrangement === 'stars' ? [0, ...powers] : [1, 3, 10, 30, 100, 300, 1000];
	const near = steps.filter((value) => x(value) >= view.x0 && x(value) < view.x1).length <= 4;
	const chosen = near ? steps : coarse.filter((value) => value <= top);
	return chosen.map((value, i) => {
		const next = chosen[i + 1];
		return {
			x: x(value),
			label: i === 0 || near ? counted(value, unit).replace(/[\d,]+/, formatCompact(value)) : formatCompact(value),
			x0: edge(value),
			x1: next === undefined ? 1.001 : edge(next),
			what:
				next === undefined
					? `have ${formatCount(value)} ${unit}s or more`
					: next - 1 === value
						? `have ${counted(value, unit)}`
						: `have ${formatCount(value)} to ${formatCount(next - 1)} ${unit}s`,
			plain: near && next !== undefined && next - 1 === value
		};
	});
}

/** A closer or wider view that keeps a point where it is, inside the picture. `least` is the closest. */
export function zoomed(view: View, factor: number, x: number, y: number, least = 0.004): View {
	const scale = (from: number, to: number, share: number) => {
		const size = Math.min(1, Math.max(least, (to - from) * factor));
		const start = Math.min(1 - size, Math.max(0, from + share * (to - from) - share * size));
		return [start, start + size];
	};
	const [x0, x1] = scale(view.x0, view.x1, x);
	const [y0, y1] = scale(view.y0, view.y1, y);
	return { x0, x1, y0, y1 };
}

/** The same view moved along, but not past the end of the picture */
export function slid(view: View, right: number, up: number): View {
	const x = Math.min(Math.max(right, Math.min(0, -view.x0)), Math.max(0, 1 - view.x1));
	const y = Math.min(Math.max(up, Math.min(0, -view.y0)), Math.max(0, 1 - view.y1));
	return { x0: view.x0 + x, x1: view.x1 + x, y0: view.y0 + y, y1: view.y1 + y };
}

/** The days between which the plugins in a view arrived, without the last one where the view reaches the newest plugin */
export function daysIn({ x0, x1 }: Pick<View, 'x0' | 'x1'>, arrived: string[]): string {
	const end = arrived.length - 1;
	const first = Math.min(end, Math.max(0, Math.ceil(x0 * end - 1e-6)));
	const last = Math.max(first, Math.min(end, Math.floor(x1 * end + 1e-6)));
	return `${arrived[first]},${last === end ? '' : arrived[last]}`;
}
/** The part of the order of arrival that `daysIn` named, or null for anything else */
export function readDays(asked: string, arrived: string[]): Pick<View, 'x0' | 'x1'> | null {
	const [, from, to] = /^(\d{4}-\d\d-\d\d),(\d{4}-\d\d-\d\d)?$/.exec(asked) ?? [];
	if (!from) return null;
	const first = arrived.findIndex((day) => day.slice(0, 10) >= from);
	const after = to ? arrived.findIndex((day) => day.slice(0, 10) > to) : -1;
	const last = after < 0 ? arrived.length - 1 : after - 1;
	if (first < 0 || last < first) return null;
	return { x0: arrivalX(first - 0.5, arrived.length), x1: arrivalX(last + 0.5, arrived.length) };
}

/** A view in ten-thousandths of the picture, for the arrangements that go by a number */
export const nameView = ({ x0, x1, y0, y1 }: View): string => [x0, x1, y0, y1].map((side) => Math.round(side * 10_000)).join(',');
export function readView(asked: string): View | null {
	if (!/^-?\d{1,5}(,-?\d{1,5}){3}$/.test(asked)) return null;
	const [x0, x1, y0, y1] = asked.split(',').map((side) => Number(side) / 10_000);
	return x1 - x0 > 0.001 && y1 - y0 > 0.001 ? { x0, x1, y0, y1 } : null;
}

/** The part of an arrangement that a link names, except for a cluster, whose place depends on the picture */
export function askedView(laid: Arrangement, asked: string, arrived: string[]): View | null {
	if (laid === 'category') return null;
	if (laid !== 'arrival') return readView(asked);
	const days = readDays(asked, arrived);
	return days && { ...days, y0: 0, y1: 1 };
}
/** The part among those with a label that a view shows, if it is one of them */
export const partIn = <T extends { x0: number; x1: number }>(parts: T[], view: View, near: number): number =>
	parts.findIndex(({ x0, x1 }) => Math.abs(x0 - view.x0) < near && Math.abs(x1 - view.x1) < near);

/** The view that shows one cluster. The same share of the width and the height keeps it round. */
export function viewOfCluster({ x, y, r, ry }: Cluster): View {
	const half = Math.max(r, ry) * 1.06;
	return { x0: x - half, x1: x + half, y0: y - half, y1: y + half };
}

/** What plugins that arrived between two days have in common, after "plugins" */
export const arrivedBetween = (from: string, to: string): string =>
	from === to
		? `arrived on ${longDate(from)}`
		: `arrived from ${from.slice(0, 4) === to.slice(0, 4) ? formatDate(from, { month: 'long', day: 'numeric' }) : longDate(from)} to ${longDate(to)}`;

/** Which plugins get their name, best first. Each arrangement has its own interesting corners. */
export function worthNaming(
	laid: Arrangement,
	known: number[],
	{ x, heights, reviewed }: { x: Float32Array; heights: number[]; reviewed: number }
): number[] {
	const best = (score: (at: number) => number) => {
		const scores = new Map(known.map((at) => [at, score(at)]));
		return [...known].sort((a, b) => scores.get(b)! - scores.get(a)!).slice(0, 60);
	};
	const popular = (at: number) => heights[at];
	const lists =
		laid === 'updated'
			? // Popular ones, and among those the ones that have been quiet for long
				[best(popular), best((at) => heights[at] - 0.5 * x[at])]
			: laid === 'stars' || laid === 'versions'
				? // The largest both ways, and the ones furthest from what most plugins do
					[
						best(popular),
						best((at) => x[at]),
						best((at) => x[at] - heights[at]),
						best((at) => heights[at] - x[at] - (x[at] < 0.2 ? 1 : 0))
					]
				: laid === 'arrival'
					? [best((at) => heights[at] - (at < reviewed ? 0 : 9)), best((at) => heights[at] - (at < reviewed ? 9 : 0))]
					: [best(popular)];
	return [...new Set(Array.from({ length: 60 }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat())];
}

/**
 * The finding above each arrangement but the first, worked out from the numbers of the plugins it
 * shows. `order` goes from the least to the most downloaded.
 */
export function finding(
	laid: Arrangement,
	order: number[],
	more: SkyMore,
	{ nameOf, weekly, ofThese = 'plugins' }: { nameOf: (at: number) => string | undefined; weekly: boolean; ofThese?: string }
): string {
	if (!order.length) return '';
	const ranked = [...order].reverse();
	if (laid === 'category') {
		const counts = more.categories.map(({ name }, i) => ({
			name,
			size: order.filter((at) => more.category[at] === i).length
		}));
		const [first] = counts.sort((a, b) => b.size - a.size);
		return `${first.name} is the largest cluster, with ${formatCount(first.size)} of the ${formatCount(order.length)} ${ofThese}`;
	}
	if (laid === 'updated') {
		const first = ranked.slice(0, 100);
		const quiet = first.filter((at) => more.updated[at] > 365 * 24).length;
		return `${quiet} of the ${first.length} ${weekly ? `${ofThese} downloaded most this week` : `most downloaded ${ofThese}`} had no new version in the past year`;
	}
	const values = laid === 'stars' ? more.stars : more.versions;
	const known = order.filter((at) => values[at] !== null);
	if (!known.length) return '';
	const most = known.reduce((best, at) => (values[at]! > values[best]! ? at : best));
	if (laid === 'stars') {
		const same = nameOf(most) === nameOf(ranked[0]);
		const named = nameOf(most) ?? 'One plugin';
		return same
			? `${named} has both the most stars on GitHub and the most downloads${weekly ? ' this week' : ''}`
			: `${named} has the most stars on GitHub, but ${nameOf(ranked[0])} has the most downloads${weekly ? ' this week' : ''}`;
	}
	const middle = known.map((at) => values[at]!).sort((a, b) => a - b)[Math.floor(known.length / 2)];
	return `Half of the ${ofThese} have had ${middle} versions or fewer, while ${nameOf(most) ?? 'one'} has had ${formatCount(values[most]!)}`;
}

/** On the way from one view to another, where every moment zooms by the same factor */
export function between(from: View, to: View, share: number): View {
	const way = (a0: number, a1: number, b0: number, b1: number) => {
		const [a, b] = [a1 - a0, b1 - b0];
		const done = Math.abs(b / a - 1) < 1e-3 ? share : (a * (b / a) ** share - a) / (b - a);
		return [a0 + (b0 - a0) * done, a1 + (b1 - a1) * done];
	};
	const [x0, x1] = way(from.x0, from.x1, to.x0, to.x1);
	const [y0, y1] = way(from.y0, from.y1, to.y0, to.y1);
	return { x0, x1, y0, y1 };
}

export const isFull = ({ x0, x1, y0, y1 }: View) => x0 <= 0.001 && y0 <= 0.001 && x1 >= 0.999 && y1 >= 0.999;
