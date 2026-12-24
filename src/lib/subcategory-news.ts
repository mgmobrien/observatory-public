/**
 * Finds what is worth telling about a group of plugins, and says it in a sentence.
 *
 * Nobody writes these sentences by hand: each kind of news has a rule for when it counts and
 * wording that the counts fill in. So they are right every day, and a quiet group gets few of them.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { formatCompact, formatCount, formatDate } from './downloads/axis';
import { changeOf } from './downloads/change';
import { sumRange, toDate, toDay, uncountedDays } from './downloads/series';
import type { Member } from './subcategory-page';

/** Words, with the plugins in them kept apart so that the page can link them */
export type Text = Array<string | { id: string; name: string }>;

export type NewsKind = 'lead' | 'close' | 'climbing' | 'version' | 'new' | 'milestone' | 'falling';

export interface NewsItem {
	kind: NewsKind;
	/** The plugin it is about */
	id: string;
	text: Text;
	/** The day it happened, or the end of the week it is about */
	date: string;
	/** Downloads in each of the last weeks, newest last */
	weeks: Array<number | null>;
}

const NEWS_COUNT = 6;
const PER_KIND = 2;
const CHART_WEEKS = 13;
/** Weeks back in which a change of leader is still news */
const LEAD_WEEKS = 8;
const VERSION_DAYS = 14;
const NEW_DAYS = 28;
const MILESTONE_DAYS = 14;
/** Below this many downloads a week, large percentages are chance */
const MIN_WEEK = 100;
/** Days between versions that make the next one news by itself */
const LONG_BREAK = 180;
const MILESTONES = [1e4, 2.5e4, 5e4, 1e5, 2.5e5, 5e5, 1e6, 2e6, 3e6, 5e6, 1e7];

const day = (date: string) => formatDate(date, { month: 'long', day: 'numeric' });
const link = ({ id, name }: Member) => ({ id, name });

/** "14 months", "2 years" */
export function spell(days: number): string {
	const months = Math.round(days / 30.44);
	if (months < 24) return `${months} months`;
	return `${Math.round(days / 365.25)} years`;
}

type Scored = NewsItem & { score: number };

/** `members` go from the most to the least downloaded this week */
export function findNews(members: Member[], dataDate: string): { opening: Text; news: NewsItem[] } {
	const today = toDay(dataDate);
	const facts = members.map((member) => {
		const { value, compared } = sumRange(member.series, 'week');
		return { member, week: value ?? 0, compared, change: changeOf(compared) };
	});
	const total = facts.reduce((all, { week }) => all + week, 0);
	const items: Scored[] = [];
	const add = (kind: NewsKind, member: Member, date: string, score: number, text: Text) =>
		items.push({
			kind,
			id: member.id,
			text,
			date,
			score,
			weeks: member.series.weekly.slice(-CHART_WEEKS)
		});

	const [first, second] = facts;
	const lead = first && findLead(members, dataDate);
	if (lead) {
		add('lead', lead.member, lead.since, 100 - 3 * lead.weeks, [
			link(lead.member),
			` overtook `,
			link(lead.before),
			` in the week to ${day(lead.since)}, and has been the most downloaded here since.`
		]);
	} else if (second && second.week >= MIN_WEEK && first.week - second.week <= 0.1 * first.week) {
		add('close', second.member, dataDate, 85, [
			link(second.member),
			first.week === second.week
				? ` and `
				: ` is only ${formatCount(first.week - second.week)} downloads behind `,
			link(first.member),
			first.week === second.week ? ` are level this week.` : ` this week.`
		]);
	}

	for (const { member, week, compared, change } of facts) {
		const { series, releases } = member;
		const latest = releases.at(-1);
		const sinceVersion = latest ? today - toDay(latest[1]) : Infinity;
		const age = today - toDay(series.start);

		// Counts that stop and come back would make a plugin look as if it had jumped
		const steady = !series.weekly.slice(-CHART_WEEKS).includes(null) && !uncountedDays(series);
		if (steady && age > NEW_DAYS && week >= MIN_WEEK && change !== null && compared) {
			const gain = compared.value - compared.previous;
			const size =
				Math.min(40, 100 * Math.abs(change)) / 2 + Math.min(20, (200 * Math.abs(gain)) / total);
			const after =
				latest && sinceVersion < VERSION_DAYS && change > 0
					? `, after version ${latest[0]} came out on ${day(latest[1])}`
					: '';
			if (change >= 0.2) {
				add('climbing', member, dataDate, 50 + size, [
					link(member),
					change >= 1
						? ` had ${formatCount(week)} downloads this week, up from ${formatCount(compared.previous)} the week before${after}.${formerPeak(series.weekly, dataDate)}`
						: ` is up ${Math.round(100 * change)}% on last week, with ${formatCount(week)} downloads${after}.${formerPeak(series.weekly, dataDate)}`
				]);
			} else if (change <= -0.3 && week >= 0.05 * total) {
				add('falling', member, dataDate, 25 + size, [
					link(member),
					` fell to ${formatCount(week)} downloads this week, from ${formatCount(compared.previous)} the week before.`
				]);
			}
		}

		if (latest && sinceVersion < VERSION_DAYS && age > NEW_DAYS && week >= MIN_WEEK / 4) {
			// A version that several others followed on the same days is one piece of work
			const before = releases.findLast(([, date]) => toDay(latest[1]) - toDay(date) > VERSION_DAYS);
			const pause = before ? toDay(latest[1]) - toDay(before[1]) : 0;
			const long =
				week >= MIN_WEEK &&
				pause >= LONG_BREAK &&
				releases.filter(([, date]) => date > before![1]).length < 4;
			const recent = releases.filter(([, date]) => today - toDay(date) < NEW_DAYS).length;
			add('version', member, latest[1], (long ? 75 : 35) + Math.min(20, (40 * week) / total), [
				link(member),
				long
					? ` came out in version ${latest[0]} on ${day(latest[1])}, its first new version in ${spell(pause)}.`
					: recent > 2
						? ` has had ${recent} versions in four weeks. The latest, ${latest[0]}, came out on ${day(latest[1])}.`
						: ` came out in version ${latest[0]} on ${day(latest[1])}.`
			]);
		}

		// The total before the last weeks tells whether a round number was passed in them
		const recent = series.daily.slice(-MILESTONE_DAYS);
		const earlier = series.total - recent.reduce<number>((all, v) => all + (v ?? 0), 0);
		const passed = MILESTONES.findLast((mark) => series.total >= mark && earlier < mark);
		if (passed && age > MILESTONE_DAYS) {
			let running = series.total;
			let ago = 0;
			while (ago < recent.length && running - (recent.at(-1 - ago) ?? 0) >= passed) {
				running -= recent.at(-1 - ago) ?? 0;
				ago++;
			}
			add('milestone', member, toDate(today - ago), 45 + 5 * Math.log10(passed), [
				link(member),
				` passed ${formatCount(passed)} downloads in total on ${day(toDate(today - ago))}.`
			]);
		}
	}

	const arrivals = facts
		.filter(({ member }) => today - toDay(member.series.start) < NEW_DAYS)
		.sort((a, b) => b.week - a.week);
	for (const [i, { member, week }] of arrivals.slice(0, PER_KIND).entries()) {
		const others = arrivals.length - 1;
		add('new', member, member.series.start, 55 - 10 * i + Math.min(20, (100 * week) / total), [
			link(member),
			` arrived on ${day(member.series.start)} and had ${formatCount(week)} download${week === 1 ? '' : 's'} this week` +
				(i || !others
					? '.'
					: `, the most of the ${arrivals.length} plugins that joined in the last four weeks.`)
		]);
	}

	const news: NewsItem[] = [];
	const told = new Set<string>();
	const kinds = new Map<NewsKind, number>();
	for (const { score: _, ...item } of items.sort((a, b) => b.score - a.score)) {
		if (news.length === NEWS_COUNT) break;
		if (told.has(item.id) || (kinds.get(item.kind) ?? 0) >= PER_KIND) continue;
		told.add(item.id);
		kinds.set(item.kind, (kinds.get(item.kind) ?? 0) + 1);
		news.push(item);
	}
	return { opening: openingOf(facts, total), news };
}

/** A rise back to a fraction of an earlier week needs saying, or it reads as a record */
function formerPeak(weekly: Array<number | null>, dataDate: string): string {
	const weeks = weekly.slice(-CHART_WEEKS).map((week) => week ?? 0);
	const peak = Math.max(...weeks);
	if (weeks[weeks.length - 1] > 0.6 * peak) return '';
	const ago = weeks.length - 1 - weeks.indexOf(peak);
	return ` It had ${formatCount(peak)} in the week to ${day(toDate(toDay(dataDate) - 7 * ago))}.`;
}

/** Who has led for the last weeks, when that is a change from before */
function findLead(members: Member[], dataDate: string) {
	const [first] = members;
	const at = ({ series }: Member, ago: number) => series.weekly.at(-1 - ago) ?? null;
	const leaderAt = (ago: number) =>
		members.reduce<Member | null>((best, member) => {
			// A plugin without a count that week could have been ahead of all others
			const week = member.series.weekly.length > ago ? at(member, ago) : 0;
			return (week ?? 0) > (best ? (at(best, ago) ?? 0) : 0) ? member : best;
		}, null);
	let weeks = 0;
	while (weeks <= LEAD_WEEKS && leaderAt(weeks) === first) weeks++;
	if (weeks < 2 || weeks > LEAD_WEEKS) return null;
	const before = leaderAt(weeks);
	// The one before must have led for a while too, or the two only take turns
	if (!before || leaderAt(weeks + 1) !== before || leaderAt(weeks + 2) !== before) return null;
	if ((at(first, 0) ?? 0) < MIN_WEEK || at(first, weeks) === null) return null;
	// Falling out of the counts is not being overtaken
	if (at(before, weeks - 1) === null) return null;
	return {
		member: first,
		before,
		weeks,
		since: toDate(toDay(dataDate) - 7 * (weeks - 1))
	};
}

function openingOf(facts: Array<{ member: Member; week: number }>, total: number): Text {
	const [first, second, third] = facts;
	if (!first?.week) return ['None of these plugins had a counted download this week.'];
	const share = first.week / total;
	const percent = `${Math.round(100 * share)}%`;
	if (!second?.week) {
		return [link(first.member), ` had all ${formatCount(total)} downloads here this week.`];
	}
	if (share >= 0.5) {
		return [
			link(first.member),
			` has ${percent} of this week’s ${formatCompact(total)} downloads, and `,
			link(second.member),
			` comes next with ${Math.round((100 * second.week) / total)}%.`
		];
	}
	const together = (first.week + second.week + (third?.week ?? 0)) / total;
	return third?.week && together >= 0.5
		? [
				link(first.member),
				`, `,
				link(second.member),
				` and `,
				link(third.member),
				` share ${Math.round(100 * together)}% of this week’s ${formatCompact(total)} downloads.`
			]
		: [
				link(first.member),
				` leads with ${percent} of this week’s ${formatCompact(total)} downloads, ahead of `,
				link(second.member),
				` with ${Math.round((100 * second.week) / total)}%.`
			];
}
