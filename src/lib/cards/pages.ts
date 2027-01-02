/**
 * What the link picture of each page and of each chart shows. The title and the line under it are
 * also the title and the text that a chat app puts beside the picture of a chart.
 *
 * The numbers come from the same small files as the page, so a picture never says something else.
 */
import { error } from '@sveltejs/kit';
import { blockedPlugins } from '$lib/blocked-plugins';
import { awardTitle, monthName } from '$lib/awards';
import { arrangeStars } from '$lib/badges/stars';
import { AUTOMATIC_REVIEW_DATE, type DepartedPluginsFile } from '$lib/departed-plugins';
import { dateTicks, formatAbout, formatCompact, formatCount, formatDate, shortDate } from '$lib/downloads/axis';
import { changeOf, changeReach, percentText } from '$lib/downloads/change';
import { MAX_LINES, leaderColors, pickedColors } from '$lib/downloads/colors';
import {
	ALL,
	EXPLORER_RANGES,
	HOME_RANGE,
	VIEWS as EXPLORER_VIEWS,
	START_SPAN,
	explorerDays,
	growthDays,
	offScale,
	type ExplorerData
} from '$lib/downloads/explorer';
import {
	PERIODS,
	RANGES,
	RANGE_DAYS,
	RANGE_LENGTHS,
	buckets,
	bucketsBefore,
	buildSeries,
	isByWeek,
	lineDays,
	lineValues,
	runningValues,
	sumRange,
	toDate,
	toDay,
	weeklyTotals,
	type DownloadSeries,
	type Period,
	type Range
} from '$lib/downloads/series';
import { skyHeight, unpackHeights, type SkyMore, type SkyPlugins } from '$lib/downloads/sky';
import {
	across,
	arrivalLevels,
	arrivedBetween,
	askedView,
	finding,
	FULL,
	isFull,
	partIn,
	valueSpans,
	type Arrangement
} from '$lib/downloads/sky-arrange';
import type { TrendPlugin, Trends } from '$lib/downloads/trends';
import {
	OPENING as REPLAY_OPENING,
	REPLAY_RANGES,
	describeReplay,
	playback,
	stepAt,
	stepEnd,
	stepWeeks,
	type Replay
} from '$lib/downloads/replay';
import {
	GROWTH_OPENING,
	GROWTH_RANGES,
	GROWTH_VIEWS,
	growthSteps,
	openingCategories,
	ranks,
	shareChanges,
	shareText,
	type GrowthRange,
	type GrowthWeeks
} from '$lib/category-growth';
import { guides } from '$lib/guides/guides';
import fallingNumbers from '../../routes/guides/falling-downloads/numbers.json';
import { people } from '$lib/loadouts/people';
import { navGroups } from '$lib/navigation';
import type { CategoriesPageData, CategoryPageData, LongerPeriods, PeriodTile, PeriodTiles, Tiled } from '$lib/page-data';
import { PAGE_DATA_PATH } from '$lib/page-data';
import { boomHeadline, times, yearlyGrowth } from '$lib/plugin-boom';
import { families, modesText, placeDots, unpack } from '$lib/themes';
import { USE_RANGE, USE_RANGES, USE_TITLE, describeUse } from '$lib/in-use';
import { ordinal } from '$lib/plugin-opening';
import { SPANS } from '$lib/subcategory-page';
import {
	loadAward,
	loadAwardMonth,
	loadBlocked,
	loadBoom,
	loadThemes,
	loadCategories,
	loadCategory,
	loadCategoryLeaders,
	loadDates,
	loadHome,
	loadLeaders,
	loadMaker,
	loadMakers,
	loadNew,
	loadPlugin,
	loadSky,
	loadSubcategory,
	loadTheme,
	loadThisWeek,
	loadUnlisted,
	loadUpdates,
	loadVault,
	loadLoadout,
	loadVaults
} from '$lib/server/page-data';
import { charted } from '$lib/unlisted';
import { pickFrom, readHidden, readPlaces, type ShareChoice } from '$lib/share';
import type { VaultsPageData } from '$lib/shared-vaults';
import type { ThisWeek } from '$lib/this-week';
import type { NamedPlugin, TwoByTwoChart } from '$lib/two-by-two';
import { decodeDownloads, sortVersions } from '$lib/utils/plugin-history';
import {
	bestDetail,
	cutLine,
	dayOf,
	drawsVersions,
	falls,
	findGroup,
	groupsOf,
	prepareVersionLine,
	readTotals,
	weeklyRate
} from '$lib/version-line';
import {
	draw as drawComparison,
	RANGE_STEPS,
	firstView,
	lineUp,
	rangeSource,
	startsWithLeaders,
	viewsFor,
	RANGES as COMPARE_RANGES,
	type Compared
} from '$lib/compare';
import type { CategoryLeaders, ComparedPlugin } from '$lib/next-plugins';
import {
	bandChart,
	bridge,
	bars,
	dotScale,
	dots,
	lines,
	mountain,
	keyHeight,
	namedBars,
	onPage,
	placeKey,
	rows,
	treemap,
	type,
	type CardDot,
	type NamedLine,
	type Values
} from './charts';
import {
	COLORS,
	FAINT,
	GREEN,
	INK,
	MARGIN,
	ORANGE,
	SOFT,
	WIDTH,
	colorOf,
	readable,
	shorten,
	text,
	textWidth,
	type Box,
	type Card
} from './draw';
import { drawWith, drawing } from './drawing';
import {
	TOGETHER,
	pageBars,
	pageColumns,
	pagePlaces,
	pageReplay,
	pageScatter,
	pageStacks,
	pageTiles,
	pageTimeline,
	pageTogether,
	pageTwoByTwo,
	pageUse,
	pageVersions,
	pageWaves
} from './page-charts';
import { pageSky, pageThemes } from './page-pictures';

type Fetch = typeof fetch;
interface Asked {
	fetch: Fetch;
	/** What the pattern of the page caught, such as the id of a plugin */
	ids: string[];
	choice: ShareChoice;
	/** What they switched off in the key of the chart. It keeps its color for when it is shown. */
	hide: Set<string>;
	/** The days that downloads were counted on, up to the day the picture is about */
	dates: string[];
}
type Draft = Omit<Card, 'alt' | 'seed'> & { alt?: string };
type Maker = (asked: Asked) => Promise<Draft>;

const through = (date: string) => shortDate(date);
const oneOf = <T extends string>(all: readonly T[], value: string | undefined, fallback: T): T =>
	all.find((one) => one === value) ?? fallback;
const plural = (count: number, noun: string) => `${formatCount(count)} ${noun}${count === 1 ? '' : 's'}`;

/** How a title names the period */
const LAST: Record<Range, string> = {
	week: 'in the last 7 days',
	month: 'in the last 30 days',
	quarter: 'in the last 3 months',
	half: 'in the last 6 months',
	year: 'in the last 12 months',
	all: 'of all time'
};

const readJson = async <T>(fetch: Fetch, path: string): Promise<T> => {
	const response = await fetch(path);
	if (!response.ok) throw error(500, `Failed to load ${path}`);
	return response.json();
};

/** What is left of the lines or bands after some were switched off */
const seen = <T extends { id?: string }>(all: T[], hide: Set<string>): T[] =>
	all.filter(({ id }) => !id || !hide.has(id));

/**
 * The chart of the page in a link picture too, for what someone changed there. Drawn smaller and then
 * enlarged, because a link picture is seen at the size of a phone.
 */
const asPicture =
	(page: (box: Box) => string) =>
	(box: Box): string => {
		if (drawing.calm) return page(box);
		const by = 1.35;
		const small = { x: box.x / by, y: box.y / by, width: box.width / by, height: box.height / by - 14 };
		const width = drawing.width / by;
		return `<g transform="scale(${by})">${drawWith({ ...drawing, calm: true, width, edge: MARGIN / by }, () => page(small))}</g>`;
	};

const below = (box: Box, height: number): Box => ({ ...box, y: box.y + height, height: box.height - height });

/* Plugins */

/** A plugin's name is in every sentence, so its page data is loaded once and read by each chart */
async function openPlugin({ fetch, ids: [id], dates }: Asked) {
	const plugin = await loadPlugin(fetch, id);
	const points = decodeDownloads(dates, plugin.history ?? undefined);
	const counts = buildSeries(points);
	// Downloads on a day need the count of the day before, so a plugin counted once has nothing to draw
	const series = counts?.daily.length ? counts : null;
	return {
		id,
		plugin,
		points,
		series,
		name: readable(plugin.metadata.name) || id,
		total: plugin.metadata.totalDownloads || (counts?.total ?? 0),
		dataDate: dates[dates.length - 1]
	};
}
type OpenPlugin = Awaited<ReturnType<typeof openPlugin>>;

/** The most telling place a plugin has, by the same rule for every plugin */
function standing({ plugin: { totalRank, categoryWeek, categoryName } }: OpenPlugin): string | null {
	if (totalRank && totalRank.rank <= 1000)
		return `#${formatCount(totalRank.rank)} of all Obsidian plugins by downloads`;
	if (categoryWeek && categoryName && categoryWeek.rank <= Math.max(10, categoryWeek.of / 4))
		return `#${formatCount(categoryWeek.rank)} of ${formatCount(categoryWeek.of)} ${categoryName} plugins by downloads this week`;
	return null;
}

function downloadsChart(
	{ series, plugin }: OpenPlugin,
	range: Range,
	withVersions = false,
	hide = new Set<string>()
): Draft['chart'] {
	if (!series || series.weekly.length < 2) return undefined;
	const shown = buckets(series, range);
	const jumps = series.steps.filter(({ change }) => change > 0).map(({ date }) => date);
	const [from, to] = [shown[0].to, series.end];
	const span = Math.max(1, toDay(to) - toDay(from));
	if (hide.has('versions')) withVersions = false;
	const marks = (withVersions ? (plugin.history?.versions ?? []) : [])
		.map(([, date]) => (toDay(date) - toDay(from)) / span)
		.filter((at) => at >= 0 && at <= 1);
	const values = shown.map(({ value }) => value);
	const pale = shown.flatMap(({ estimated }, i) => (estimated ? [i] : []));
	const cut = shown.flatMap((bar, i) => (jumps.some((date) => date >= bar.from && date <= bar.to) ? [i] : []));
	const before = hide.has('before') ? [] : bucketsBefore(series, range).map(({ value }) => value);
	const released = withVersions
		? shown.flatMap((bar, i) =>
				(plugin.history?.versions ?? []).some(([, date]) => date >= bar.from && date <= bar.to) ? [i] : []
			)
		: [];
	const beforeName = range === 'all' ? '' : `The ${RANGE_LENGTHS[range]} before`;
	const asBars = pageBars(
		values,
		{ from, to },
		{
			before,
			beforeName,
			pale,
			cut,
			marked: released,
			key: [
				...(released.length ? [{ name: 'New version', color: ORANGE, shape: 'tick' as const }] : []),
				...(before.length ? [{ name: beforeName, color: '#71717c', shape: 'line' as const }] : []),
				...(pale.length || cut.length
					? [
							{
								name: !cut.length ? 'Estimated' : pale.length ? 'Estimated or cut off' : 'Cut off',
								color: GREEN,
								shape: 'bar' as const,
								faint: 0.4
							}
						]
					: [])
			]
		}
	);
	const asMountain = mountain(
		values,
		{ from, to },
		{
			cut,
			marks
		}
	);
	return onPage(asBars, asMountain);
}

function downloadsUnit(series: DownloadSeries, range: Range): string {
	const shown = buckets(series, range);
	const days = toDay(shown[1]?.to ?? shown[0].to) - toDay(shown[0].to);
	return `${days <= 1 ? 'Daily' : days <= 7 ? 'Weekly' : 'Monthly'} downloads`;
}

const pluginPage: Maker = async (asked) => {
	const opened = await openPlugin(asked);
	const { plugin, name, total, series } = opened;
	const { metadata, departure } = plugin;
	const by = metadata.author ? `by ${metadata.author}` : 'Obsidian plugin';
	const range: Range = series && series.weekly.length > 52 ? 'year' : 'all';
	const chart = downloadsChart(opened, range);
	const place = standing(opened);
	const rank = plugin.totalRank && plugin.totalRank.rank <= 1000 ? plugin.totalRank.rank : null;
	const placed =
		departure || !place
			? ''
			: rank
				? `, the ${rank === 1 ? '' : `${ordinal(rank)} `}most of any Obsidian plugin`
				: `, and ${place}`;
	return {
		title: name,
		line: departure
			? `${metadata.author ? `${by}, last` : 'Last'} listed by Obsidian on ${shortDate(departure.lastListed)}`
			: (place ?? metadata.description),
		stat: total
			? {
					value: formatCompact(total),
					label: 'total downloads',
					told: `${formatCompact(total)} total downloads${placed}`
				}
			: undefined,
		corner: chart ? 'Obsidian plugin, weekly downloads' : 'Each star is an Obsidian plugin',
		chart,
		unit: series ? downloadsUnit(series, range) : undefined,
		// Too new for a chart, so it is shown among all the others
		behind: chart ? undefined : await starfield(asked.fetch, { id: opened.id, name })
	};
};

const pluginDownloads: Maker = async (asked) => {
	const opened = await openPlugin(asked);
	const { series, name } = opened;
	if (!series) return pluginPage(asked);
	const fallback: Range = series.weekly.length > 52 ? 'year' : 'all';
	const range = oneOf(RANGES, asked.choice.period, fallback);
	if (asked.choice.measure === 'total') {
		const totals = weeklyTotals(opened.points);
		const dates = { from: toDate(toDay(series.end) - 7 * (totals.length - 1)), to: series.end };
		const line = `Counted since ${formatDate(series.start, { month: 'long', year: 'numeric' })}`;
		return {
			title: `Total downloads of ${name}`,
			line,
			stat: {
				value: formatCompact(opened.total),
				label: 'downloads',
				told: `${formatCompact(opened.total)} downloads in total`
			},
			corner: through(series.end),
			unit: 'Total downloads',
			chart: onPage(pageBars(totals, dates), mountain(totals, dates))
		};
	}
	const { value, compared } = sumRange(series, range);
	const change = changeOf(compared);
	const [{ to: from }] = buckets(series, range);
	const versions = opened.plugin.history?.versions ?? [];
	const marked = versions.some(([, date]) => date >= from && date <= series.end);
	const findings = [
		change !== null && range !== 'all' && `${percentText(change)} compared with the ${RANGE_LENGTHS[range as Period]} before`,
		asked.hide.has('versions')
			? ''
			: marked
				? 'with new versions marked in orange'
				: versions.length > 0 && 'with no new version in this time'
	].filter(Boolean);
	return {
		title: `${name} ${range === 'all' ? 'downloads since it began' : `downloads ${LAST[range]}`}`,
		line: findings.join(', ').replace(/^w/, 'W'),
		stat: {
			value: formatCompact(value ?? 0),
			label: 'downloads',
			told: [`${formatCompact(value ?? 0)} downloads`, ...findings].join(', ')
		},
		corner: through(series.end),
		unit: downloadsUnit(series, range),
		chart: downloadsChart(opened, range, true, asked.hide)
	};
};

/** The line under a chart of versions: its period, and what the colors are */
const colorsOf = (when: string, each: boolean) =>
	`${when}, with a new color for each ${each ? 'version' : 'group of versions'}`;
const capital = (words: string) => `${words.charAt(0).toUpperCase()}${words.slice(1)}`;

/** The chart of versions with what someone changed on it, as in VersionChart.svelte */
function versionsAs(
	choice: ShareChoice,
	{
		name,
		line,
		totals,
		steps,
		end
	}: Pick<DownloadSeries, 'steps' | 'end'> & {
		name: string;
		line: NonNullable<ReturnType<typeof prepareVersionLine>>;
		totals: number[];
	}
): Draft {
	const last = totals.length - 1;
	const group = findGroup(line.versions, last, choice.at);
	const period = pickFrom(
		(['quarter', 'half', 'year'] as const).filter((range) => last > RANGE_DAYS[range]),
		choice.period
	);
	const from = group ? group.from : period ? last - RANGE_DAYS[period] : 0;
	const to = group ? Math.max(group.to, from + 1) : last;
	const detail =
		group || choice.view === 'each'
			? 'each'
			: choice.view === 'groups'
				? groupsOf(line.versions, last)
				: bestDetail(line.versions, from, last);
	const weekly = choice.measure === 'weekly';
	const since = from > 0 ? totals[from] : 0;
	const jumps = steps.filter(({ change }) => change > 0).map(({ date }) => toDay(date) - toDay(line.start));
	const when = group
		? `while ${group.name} was the newest version`
		: period
			? LAST[period]
			: `since ${formatDate(line.start, { month: 'long', year: 'numeric' })}`;
	const got = Math.max(0, Math.round(totals[to] - since));
	return {
		title: weekly ? `Weekly downloads of ${name}` : `How ${name} grew`,
		line: capital(colorsOf(when, detail === 'each')),
		stat: {
			value: formatCompact(got),
			label: since || group ? 'downloads in that time' : 'total downloads',
			told: `${formatCompact(got)} downloads ${colorsOf(when, detail === 'each')}`
		},
		corner: through(end),
		unit: weekly
			? 'Weekly downloads'
			: since
				? `Downloads since ${shortDate(dayOf(line, from))}`
				: 'Total downloads',
		glow: COLORS[0],
		chart: asPicture(
			pageVersions(
				cutLine(line.versions, detail, last),
				weekly ? weeklyRate(totals, falls(totals)) : totals.map((total) => Math.max(0, total - since)),
				line.start,
				end,
				{ from, to, jumps: weekly ? jumps : [], says: weekly ? 'that week' : '' }
			)
		)
	};
}

const pluginVersions: Maker = async (asked) => {
	const { plugin, points, name, series } = await openPlugin(asked);
	const versions = sortVersions(plugin.history?.versions ?? []);
	const line = prepareVersionLine(points, versions, plugin.releases);
	if (!series || !drawsVersions(line)) return pluginDownloads(asked);
	const totals = readTotals(line);
	const last = totals.length - 1;
	if (asked.choice.measure || asked.choice.period || asked.choice.view || asked.choice.at) {
		const changed = versionsAs(asked.choice, { name, line, totals, steps: series.steps, end: series.end });
		if (changed) return changed;
	}
	const detail = bestDetail(line.versions, 0, last);
	const stretches = cutLine(line.versions, detail, last);
	const top = Math.max(...totals) * 1.04;
	const since = `since ${formatDate(line.start, { month: 'long', year: 'numeric' })}`;
	return {
		title: `How ${name} grew`,
		line: capital(colorsOf(since, detail === 'each')),
		stat: {
			value: formatCompact(totals[last]),
			label: 'total downloads',
			told: `${formatCompact(totals[last])} downloads ${colorsOf(since, detail === 'each')}`
		},
		corner: through(series.end),
		unit: 'Total downloads',
		glow: COLORS[0],
		chart: onPage(pageVersions(stretches, totals, line.start, series.end), (box: Box) => {
			const plot = { ...box, height: box.height - 50 };
			const width = drawing.width;
			const x = (day: number) => +(plot.x + (day / Math.max(1, last)) * width).toFixed(1);
			const y = (value: number) => +(plot.y + plot.height * (1 - value / top)).toFixed(1);
			const floor = plot.y + plot.height;
			const step = Math.max(1, Math.floor(last / 400));
			const names: string[] = [];
			let edge = -Infinity;
			const spanned = line.versions.length ? toDay(series.end) - toDay(line.start) : 1;
			drawing.marks.push({
				kind: 'track',
				x: plot.x,
				y: plot.y,
				width,
				height: plot.height,
				...(() => {
					const picked = Array.from({ length: Math.ceil((last + 1) / step) }, (_, i) => Math.min(last, i * step));
					const version = (day: number) => stretches.findLastIndex(({ from }) => from <= day);
					return {
						heads: picked.map((day) =>
							shortDate(toDate(toDay(line.start) + Math.round((day / Math.max(1, last)) * spanned)))
						),
						lines: [
							{
								name: '',
								color: COLORS[0],
								at: picked.map((day) => y(totals[day])),
								says: picked.map(
									(day) => `${formatCount(totals[day])} with version ${stretches[version(day)]?.name ?? ''}`
								)
							}
						]
					};
				})()
			});
			const areas = stretches
				.map(({ from, to, name }, i) => {
					const days = [];
					for (let day = from; day < to; day += step) days.push(day);
					days.push(to);
					const path = days.map((day) => `${x(day)} ${y(totals[day])}`).join('L');
					const color = colorOf(i);
					const width = x(to) - x(from);
					const words = name.length > 9 ? '' : name;
					const middle = (x(from) + x(to)) / 2;
					if (
						words &&
						width > words.length * 15 + 12 &&
						middle - words.length * 8 > edge &&
						floor - y(totals[Math.round((from + to) / 2)]) > 48
					) {
						names.push(
							text(middle, floor - 16, words, {
								size: type(25),
								weight: 'Bold',
								anchor: 'middle',
								halo: true
							})
						);
						edge = middle + words.length * 8;
					}
					return `<path d="M${path}L${x(to)} ${floor}L${x(from)} ${floor}Z" fill="${color}" fill-opacity="0.42"/><path d="M${path}" fill="none" stroke="${color}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
				})
				.join('');
			const dates = [line.start, series.end].map((date, i) =>
				text(i ? width - 20 : 20, floor + 34, shortDate(date), {
					size: type(23),
					fill: FAINT,
					anchor: i ? 'end' : 'start'
				})
			);
			return `${areas}${names.join('')}<path d="M0 ${floor}H${width}" stroke="#fff" stroke-opacity="0.28" stroke-width="2"/>${dates.join('')}`;
		})
	};
};

const asCompared = (plugin: ComparedPlugin): Compared => ({
	...plugin,
	values: plugin.weeks
});
const COMPARE_COLORS = [0, 1, 3, 4, 6].map((i) => COLORS[i]);
const HALF_YEAR = 26;

type ComparedCategory = { id: string; name: string } & CategoryLeaders;

/** The comparison as it opens on the page, or with what the reader chose there */
async function comparison(
	{ fetch, choice, hide }: Asked,
	own: ComparedPlugin,
	name: string,
	similar: ComparedPlugin[],
	category: ComparedCategory | undefined,
	dataDate: string,
	/** Whose plugins these are, on the page of a maker */
	maker?: string
): Promise<Draft> {
	const drawable = (plugins: ComparedPlugin[]) =>
		plugins.filter(({ id, weeks }) => id !== own.id && weeks.length > 1).slice(0, 4);
	const [leaders, close] = [drawable(category?.plugins ?? []), drawable(similar)];
	const useLeaders =
		leaders.length > 0 && !(maker && close.length) && (!close.length || startsWithLeaders(asCompared(own), leaders));
	const load = (id: string) => loadPlugin(fetch, id).catch(() => null);
	// Each place has its color, also when the one before it is empty
	const slots = choice.with
		? (await Promise.all(readPlaces(choice.with, own.id, 5).map((id) => id && load(id)))).map(
				(plugin) => (plugin && plugin.next?.self) || null
			)
		: [];
	const chosen = slots.flatMap((plugin) => plugin ?? []);
	const others = chosen.length ? chosen : useLeaders ? leaders : close;
	const places = chosen.length ? slots : others;

	const range = pickFrom(COMPARE_RANGES, choice.period) ?? 'half';
	const source = rangeSource(range);
	const tracks: Compared[] =
		source === 'page'
			? [own, ...others].map(asCompared)
			: (
					await Promise.all(
						[own, ...others].map(async (plugin) => {
							const track = (await load(plugin.id))?.tracks?.[source];
							return track ? { ...asCompared(plugin), ...track } : null;
						})
					)
				).filter((track) => track !== null);
	const steps =
		RANGE_STEPS[range] ??
		Math.max(
			HALF_YEAR,
			...tracks.map(
				({ values }) =>
					values.length -
					Math.max(
						0,
						values.findIndex((value) => value !== null)
					)
			)
		);
	const totals =
		category && lineUp(source === 'page' ? category.totals : category.longTotals[source], steps).map((sum) => sum ?? 0);

	const possible = viewsFor(asCompared(own), HALF_YEAR, category);
	const opening = useLeaders ? firstView(asCompared(own), HALF_YEAR, category) : 'downloads';
	const view = pickFrom(possible, choice.view) ?? (chosen.length && opening === 'share' ? 'downloads' : opening);
	const compared = drawComparison(
		view,
		seen(tracks, hide),
		steps,
		category && totals && { id: category.id, name: category.name, totals },
		range === 'month' ? 'day' : 'week'
	);
	const byId = new Map([own, ...others].map((plugin) => [plugin.id, plugin]));
	const named = [...compared.values].flatMap(([id, values]) => {
		const plugin = byId.get(id);
		const color = id === own.id ? GREEN : COMPARE_COLORS[places.findIndex((other) => other?.id === id)];
		return plugin ? [{ id, name: id === own.id ? name : readable(plugin.name) || id, color, values }] : [];
	});
	const days = range === 'month' ? 1 : 7;
	const dates = { from: toDate(toDay(dataDate) - days * (steps - 1 - compared.from)), to: dataDate };
	const over = {
		month: 'in the last month',
		half: 'in the last six months',
		year: 'in the last year',
		all: 'since counting began'
	}[range];
	const what = {
		downloads: `${range === 'month' ? 'Daily' : 'Weekly'} downloads ${over}`,
		growth: `How much ${range === 'month' ? 'daily' : 'weekly'} downloads grew ${over}`,
		rank: `Rank among all Obsidian plugins ${over}`,
		share: `Share of all downloads in ${category?.name} ${over}`
	}[view];
	const latest = compared.stacked ? compared.values.get(own.id)?.at(-1) : undefined;
	const finding = latest
		? `${name} has ${latest < 0.1 ? (latest * 100).toFixed(1) : Math.round(latest * 100)}% of ${range === 'month' ? 'the latest day’s' : 'this week’s'} downloads among Obsidian’s ${category?.name} plugins`
		: what;
	const rivals = seen(others, hide)
		.slice(0, 2)
		.map((other) => readable(other.name) || other.id);
	return {
		title: maker && !chosen.length ? `How ${maker}'s plugins compare` : [name, ...rivals].join(' vs. '),
		line: finding,
		corner: latest ? `Share of downloads, ${through(dataDate)}` : through(dataDate),
		unit: compared.unit,
		chart: compared.stacked
			? bandChart(
					named.map(({ values, ...line }) => ({ ...line, weeks: values.map((value) => (value ?? 0) * 100) })),
					dates,
					false,
					(value) => `${value.toFixed(1)}%`,
					{ curved: false }
				)
			: lines(
					named.map((line) => ({ ...line, main: line.id === own.id, width: line.id === own.id ? 4 : 2.5 })),
					dates,
					{
						scale: compared.scale,
						max: compared.max,
						ticks: compared.lines.map((at) => [at, compared.label(at)]),
						say: compared.label
					}
				)
	};
}

const pluginCompare: Maker = async (asked) => {
	const [{ plugin, name, dataDate }, leaders] = await Promise.all([
		openPlugin(asked),
		loadCategoryLeaders(asked.fetch)
	]);
	const { next, metadata, categoryName } = plugin;
	const category = leaders[metadata.category] as CategoryLeaders | undefined;
	if (!next?.self || !(next.similar.length || category)) return pluginDownloads(asked);
	return comparison(
		asked,
		next.self,
		name,
		next.similar,
		category && { id: metadata.category, name: categoryName ?? metadata.category, ...category },
		dataDate
	);
};

const pluginTogether: Maker = async (asked) => {
	const { plugin, name } = await openPlugin(asked);
	const together = plugin.next?.together;
	if (!together?.plugins.length) return pluginPage(asked);
	const shown = together.plugins.slice(0, 6);
	const page = pageTogether(
		name,
		together.plugins.map((other) => ({ ...other, name: readable(other.name) || other.id })),
		asked.hide
	);
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	return {
		title: `What people use with ${name}`,
		line: asked.hide.has('share')
			? 'How often each plugin appears in public vaults'
			: `How often other plugins appear in public vaults that have ${name}`,
		corner: `${formatCount(together.vaults)} public vaults`,
		chart: asked.hide.size
			? asPicture(page)
			: onPage(
					page,
					namedBars(
						shown.map(({ id, name, share }) => ({
							id,
							name: readable(name) || id,
							value: share,
							note: percent(share),
							color: GREEN
						})),
						{ size: 28 }
					)
				)
	};
};

/** As in CategoryMap.svelte */
const AGES: Array<[days: number, label: string]> = [
	[1096, '3 years'],
	[365, '1 year'],
	[91, '3 months'],
	[30, '1 month'],
	[7, '1 week'],
	[0, 'Today']
];
const OLDEST = 2200;
const placeAge = (days: number) => 98 - (Math.log(Math.min(days, OLDEST) / 3 + 1) / Math.log(OLDEST / 3 + 1)) * 96;

/** The name of a scale, such as "How it finds a match", inside a sentence */
const inside = (name: string) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;

const pluginMap: Maker = async (asked) => {
	const { plugin, name, id, dataDate } = await openPlugin(asked);
	const chart = plugin.next?.twoByTwo;
	if (chart) {
		const shown = withGroups(chart, asked.hide, id);
		return {
			title: `Where ${name} stands ${chart.among ? `among ${chart.among}` : `in ${plugin.categoryName}`}`,
			line: `Compared by ${inside(chart.y.name)} and ${inside(chart.x.name)}`,
			corner: through(dataDate),
			glow: COLORS[0],
			chart: onPage(pageTwoByTwo(chart, id, asked.hide), twoByTwo(shown, id, asked.hide))
		};
	}
	const all = plugin.next?.map ?? [];
	if (all.length < 8) return pluginPage(asked);
	const similar = new Set(plugin.next!.similar.map(({ id }) => id));
	const kindOf = (other: string) => (other === id ? 'self' : similar.has(other) ? 'orange' : 'blue');
	const left = all.filter((dot) => !asked.hide.has(kindOf(dot.id)));
	// Without any dot there would be no scale
	const map = left.length ? left : all;
	const has = (kind: string) => map.some((dot) => kindOf(dot.id) === kind);
	const LONGEST = 2200;
	const age = (version: string) => Math.min(LONGEST, Math.max(0, toDay(dataDate) - toDay(version)));
	const [low, high] = [Math.min(...map.map(({ week }) => week)), Math.max(...map.map(({ week }) => week))].map((week) =>
		Math.log10(Math.max(1, week))
	);
	const key = [
		...(has('self') ? [{ name, color: GREEN }] : []),
		...(has('orange') ? [{ name: 'Similar plugins', color: ORANGE }] : []),
		...(has('blue') ? [{ name: `Others in ${plugin.categoryName}`, color: COLORS[0] }] : [])
	];
	const asPage = pageScatter(
		[...map]
			.sort((a, b) => b.week - a.week)
			.map((dot) => ({
				id: dot.id,
				name: readable(dot.name) || dot.id,
				downloads: dot.week,
				x: placeAge(Math.max(0, toDay(dataDate) - toDay(dot.version))),
				says: `${formatCount(dot.week)} downloads this week, latest version ${shortDate(dot.version)}`,
				kind: kindOf(dot.id)
			})),
		{
			...(has('self') && { self: name }),
			...(has('orange') && { orange: 'Similar plugins' }),
			...(has('blue') && { blue: `Others in ${plugin.categoryName}` })
		},
		AGES.map(([days, label]) => [days ? placeAge(days) : 100, label]),
		'Time since the latest version'
	);
	const drawn = dots(
		[...map]
			.sort((a, b) => b.week - a.week)
			.map((dot) => ({
				id: dot.id,
				says: `${formatCount(dot.week)} downloads this week, last version ${shortDate(dot.version)}`,
				name: readable(dot.name) || dot.id,
				x: 1 - Math.log(age(dot.version) / 3 + 1) / Math.log(LONGEST / 3 + 1),
				y: (Math.log10(Math.max(1, dot.week)) - low) / Math.max(0.1, high - low),
				color: dot.id === id ? GREEN : similar.has(dot.id) ? ORANGE : COLORS[0],
				radius: dot.id === id ? 13 : 8,
				main: dot.id === id
			})),
		{ inset: [50, 26, 60, 34] }
	);
	return {
		title: `Where ${name} stands in ${plugin.categoryName}`,
		line: 'Plugins with more downloads this week are higher, and recently updated ones are further right',
		corner: through(dataDate),
		glow: COLORS[0],
		unit: 'Downloads this week',
		chart: onPage(asPage, (box: Box) => placeKey(key, box) + drawn(below(box, keyHeight(key))))
	};
};

const pluginMaker: Maker = async (asked) => {
	const { plugin, dataDate } = await openPlugin(asked);
	const maker = plugin.next?.maker;
	if (!maker?.tiles?.length) return pluginPage(asked);
	return {
		title: `Everything ${maker.name} makes for Obsidian`,
		line: 'Sized by downloads this week, with growth in green and falls in orange',
		stat: {
			value: formatCount(maker.count),
			label: 'plugins',
			told: `${plural(maker.count, 'plugin')}, sized by downloads this week, with growth in green and falls in orange`
		},
		corner: through(dataDate),
		chart: onPage(
			pageTiles(
				maker.tiles.map((tile) => ({ ...tile, name: readable(tile.name) || tile.id, note: formatCount(tile.value) })),
				'flat'
			),
			treemap(maker.tiles.map((tile) => ({ ...tile, note: formatCount(tile.value) })))
		)
	};
};

/* Two-by-twos */

/** Without the groups that were switched off in the key, but always with the page's own plugin */
const withGroups = (chart: TwoByTwoChart<NamedPlugin>, hide: Set<string>, self?: string) => ({
	...chart,
	plugins: chart.plugins.filter(({ id, group }) => id === self || !hide.has(`${group}`))
});

const GROUP_COLORS = [COLORS[0], COLORS[2], COLORS[1], '#c3c8d6'];

function twoByTwo(chart: TwoByTwoChart<NamedPlugin>, self?: string, hide = new Set<string>()) {
	// Plugins with the same two scores stand side by side
	const seen = new Map<string, number>();
	// Not beyond the edge at the right
	const aside = (x: number) => (x > 9 ? -1 : 1);
	const placed = chart.plugins.map(({ id, name, x, y, group }): CardDot => {
		const cell = `${x},${y}`;
		const before = seen.get(cell) ?? 0;
		seen.set(cell, before + 1);
		return {
			id,
			says: `${chart.x.name}: ${x} of 10, ${chart.y.name}: ${y} of 10`,
			name: readable(name) || id,
			x: (x - 0.5) / 10 + aside(x) * before * 0.024,
			y: (y - 0.5) / 10 - (before % 2) * 0.03,
			color: GROUP_COLORS[group] ?? GROUP_COLORS[3],
			radius: id === self ? 14 : 11,
			main: id === self
		};
	});
	const inKey = chart.groups
		.map((name, i) => ({ name, color: GROUP_COLORS[i] ?? GROUP_COLORS[3] }))
		.filter((_, i) => !hide.has(`${i}`));
	const drawn = dots(placed, {
		inset: [30, 34, 30, 44],
		size: 24,
		under: ({ x, y, width, height }) => {
			const [cx, cy] = [x + width / 2, y + height / 2];
			const word = (at: number, down: number, value: string, anchor: 'start' | 'middle' | 'end') =>
				text(at, down, value, { size: type(24), fill: SOFT, anchor });
			return (
				`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" fill="#fff" fill-opacity="0.045"/>` +
				`<path d="M${cx} ${y}V${y + height}M${x} ${cy}H${x + width}" stroke="#fff" stroke-opacity="0.2" stroke-width="2"/>` +
				word(cx, y - 11, `↑ ${chart.y.high}`, 'middle') +
				word(x + 6, y + height + 31, `← ${chart.x.low}`, 'start') +
				word(x + width - 6, y + height + 31, `${chart.x.high} →`, 'end')
			);
		}
	});
	return (box: Box) =>
		chart.groups.length > 1 && inKey.length
			? placeKey(inKey, box, chart.key, true) + drawn(below(box, keyHeight(inKey, chart.key)))
			: drawn(box);
}

/* Leaders of everything or of a category */

type TrendMeasure = 'downloads' | 'running' | 'share';
interface TrendState {
	measure?: TrendMeasure;
	/** In place of the leaders */
	picked?: TrendPlugin[];
	hide?: Set<string>;
	count?: number;
}
function trendLines(
	trends: Trends,
	range: Range,
	{ measure = 'downloads', picked, hide = new Set(), count = 6 }: TrendState = {}
) {
	const ofLeaders = leaderColors(trends.leaders);
	const colors = picked
		? pickedColors(
				picked.map(({ id }) => id),
				ofLeaders
			)
		: ofLeaders;
	const byId = new Map(trends.plugins.map((plugin) => [plugin.id, plugin]));
	const leaders = picked ?? trends.leaders[range].map((id) => byId.get(id)!);
	const chartOf = (shown: typeof leaders, periods: number, page = {}) => {
		const days = lineDays(range, trends.end, Math.max(1, ...shown.map(({ series }) => series.weekly.length)), periods);
		const whole = lineValues(trends.all, range, days.length);
		const valuesOf = (series: DownloadSeries) => {
			if (measure === 'running') return runningValues(series, range, days.length);
			const values = lineValues(series, range, days.length);
			if (measure === 'downloads') return values;
			return values.map((value, i) => (value === null || !whole[i] ? null : (100 * value) / whole[i]!));
		};
		return lines(
			shown.map(({ id, name, series }): NamedLine => {
				const jumps = series.steps.filter(({ change }) => change > 0).map(({ date }) => toDay(date));
				const reach = range === 'week' ? 1 : 7;
				return {
					id,
					name: readable(name) || id,
					color: colorOf(colors.get(id) ?? 0),
					values: valuesOf(series),
					cut: days.flatMap((day, i) =>
						measure !== 'running' && jumps.some((jump) => jump <= toDay(day) && jump > toDay(day) - reach) ? [i] : []
					)
				};
			}),
			{ from: days[0], to: trends.end },
			measure === 'share'
				? { page, step: 0.1, format: (value) => `${value}%`, say: (value) => `${value.toFixed(value < 10 ? 1 : 0)}%` }
				: { page }
		);
	};
	// The page puts the period before beside this one, where they can be compared
	const both = range !== 'all' && measure !== 'running' && leaders.some(({ series }) => series.compared[range]);
	const sum = ({ series }: (typeof leaders)[number]) => sumRange(series, range).value ?? 0;
	const [first] = [...leaders].sort((a, b) => sum(b) - sum(a));
	return {
		chart: onPage(
			chartOf(
				seen(leaders, hide).sort((a, b) => sum(b) - sum(a)),
				both ? 2 : 1,
				both ? { split: halvesOf(range as Period) } : {}
			),
			chartOf(seen(leaders, hide).slice(0, count), 1)
		),
		glow: first && colorOf(colors.get(first.id) ?? 0),
		leader: first && { name: readable(first.name) || first.id, value: sum(first) }
	};
}
const halvesOf = (range: Period): [string, string] => [
	`The ${RANGE_LENGTHS[range]} before`,
	`Last ${RANGE_LENGTHS[range]}`
];

const lineUnit = (range: Range) => (isByWeek(range) ? 'Weekly downloads' : 'Daily downloads');
function trendCard(
	trends: Trends,
	where: string,
	{ choice, hide }: Pick<Asked, 'choice' | 'hide'>,
	{ shareOf = 'all plugins', picked }: { shareOf?: string; picked?: TrendPlugin[] } = {}
): Draft {
	const range = oneOf(RANGES, choice.period, 'year');
	const measure = oneOf(['downloads', 'running', 'share'] as const, choice.measure, 'downloads');
	const { chart, glow, leader } = trendLines(trends, range, { measure, picked, hide });
	const each = range === 'week' ? 'day' : 'week';
	const averaged = range === 'month' || range === 'quarter';
	const counts = {
		downloads: averaged ? 'Daily downloads, as a 7-day average' : `${range === 'week' ? 'Daily' : 'Weekly'} downloads`,
		running:
			range === 'all'
				? 'Total downloads'
				: `Total downloads since ${shortDate(toDate(toDay(trends.end) - RANGE_DAYS[range] + 1))}`,
		share: `Share of downloads across ${shareOf}, each ${each}`
	}[measure];
	return {
		title: picked ? `${where} compared ${LAST[range]}` : `The most downloaded ${where} ${LAST[range]}`,
		line: leader ? `${leader.name} leads with ${formatCount(leader.value)} downloads` : 'Nothing has been counted yet',
		corner: `${{ downloads: lineUnit(range), running: 'Total downloads', share: 'Share of downloads' }[measure]}, ${through(trends.end)}`,
		unit: counts,
		glow,
		chart
	};
}

const leadersPage: Maker = async (asked) =>
	trendCard((await loadLeaders(asked.fetch)).trends, 'Obsidian plugins', asked);

async function openCategory({ fetch, ids: [id] }: Asked) {
	return loadCategory<CategoryPageData>(fetch, 'categories', id);
}
const categoryPage: Maker = async (asked) => {
	const [{ category, trends }, { categories }] = await Promise.all([
		openCategory(asked),
		loadCategories<CategoriesPageData>(asked.fetch)
	]);
	const range = 'year';
	const { chart, glow, leader } = trendLines(trends, range);
	const week = categories.find(({ id }) => id === category.id)?.value;
	return {
		title: `${category.name} plugins for Obsidian`,
		line: leader
			? `${leader.name} had the most downloads in the last year`
			: category.description,
		stat: week
			? {
					value: formatCompact(week),
					label: 'downloads this week',
					told: `${formatCompact(week)} downloads this week across ${plural(category.pluginCount, 'plugin')}${leader ? `, led over the last year by ${leader.name}` : ''}`
				}
			: undefined,
		corner: through(trends.end),
		glow,
		chart
	};
};
const categoryTrends: Maker = async (asked) => {
	const { category, trends } = await openCategory(asked);
	const known = new Map(trends.plugins.map((plugin) => [plugin.id, plugin]));
	const picked = (
		await Promise.all(
			[...new Set((asked.choice.with ?? '').split(',').filter(Boolean))].slice(0, MAX_LINES).map(async (id) => {
				const leader = known.get(id);
				if (leader) return leader;
				const plugin = await loadPlugin(asked.fetch, id).catch(() => null);
				const series = plugin && buildSeries(decodeDownloads(asked.dates, plugin.history ?? undefined), trends.end);
				return series ? { id, name: plugin.metadata.name, series } : null;
			})
		)
	).flatMap((plugin) => plugin ?? []);
	return trendCard(trends, `${category.name} plugins`, asked, {
		shareOf: `Obsidian’s ${category.name} plugins`,
		picked: picked.length ? picked : undefined
	});
};
const categoryApart: Maker = async (asked) => {
	const { category, twoByTwos, trends } = await openCategory(asked);
	const chart = twoByTwos.find(({ anchor }) => anchor === asked.choice.view) ?? twoByTwos[0];
	if (!chart) return categoryPage(asked);
	return {
		title: chart.title,
		line: `${plural(chart.plugins.length, 'plugin')} in ${category.name}, placed by what sets them apart`,
		corner: through(trends.end),
		glow: COLORS[0],
		chart: onPage(pageTwoByTwo(chart, undefined, asked.hide), twoByTwo(withGroups(chart, asked.hide), undefined, asked.hide))
	};
};

/** What someone changed on the playback: another period, single periods, or an earlier date */
async function replayAs(
	{ fetch, choice }: Asked,
	source: string,
	opening: CategoryPageData['replay'],
	where: string
): Promise<Draft> {
	const known = pickFrom(['running', 'period'], choice.measure) || pickFrom(REPLAY_RANGES, choice.period);
	if (!known && !/^\d{4}-\d\d-\d\d$/.test(choice.at ?? '')) return replayCard(opening, where);
	const measure = oneOf(['running', 'period'] as const, choice.measure, REPLAY_OPENING.measure);
	const range = oneOf(REPLAY_RANGES, choice.period, REPLAY_OPENING.range);
	const replay = await readJson<Replay>(fetch, `${PAGE_DATA_PATH}/replay/${encodeURIComponent(source)}.json`);
	const film = playback(replay.plugins, measure, range);
	const last = film.frames.length - 1;
	if (last < 0) return replayCard(opening, where);
	const step = choice.at ? stepAt(choice.at, replay.end, measure, range, last + 1) : last;
	const endOf = (step: number) => stepEnd(replay.end, measure, range, last - step);
	const months = stepWeeks(measure, range) > 4 ? 'three months' : 'four weeks';
	const byId = new Map(replay.plugins.map((plugin) => [plugin.id, plugin]));
	const bars = film.frames[step].map((bar) => ({ ...bar, ...byId.get(bar.id)! }));
	const until = shortDate(endOf(step));
	const card = replayCard({ end: replay.end, bars, finding: describeReplay(replay, film, measure, range) }, where);
	return {
		...card,
		title: measure === 'running' ? `The top ${where} by ${until}` : `The top ${where} in the ${months} to ${until}`,
		still: undefined,
		unit:
			measure === 'period'
				? `Downloads in the ${months} to ${until}`
				: range === 'all'
					? `All downloads up to ${until}`
					: `Total downloads from ${shortDate(toDate(toDay(endOf(0)) - 6))} to ${until}`
	};
}

const replayCard = (replay: CategoryPageData['replay'], where: string): Draft => ({
	title: `Watch the top ${where} change places`,
	// Nothing moves on another site
	still: `The most downloaded ${where} so far`,
	line: replay.finding,
	corner: 'Press play on the page',
	glow: colorOf(replay.bars[0]?.color ?? 0),
	unit: 'All downloads so far',
	chart: onPage(
		pageReplay(replay.bars.map((bar) => ({ ...bar, name: readable(bar.name) || bar.id }))),
		namedBars(
			replay.bars.map(({ id, name, value, color }) => ({
				id,
				name: readable(name) || id,
				value,
				note: formatCompact(value),
				color: colorOf(color)
			})),
			{ size: 25 }
		)
	)
});

const subcategoryPage: Maker = async ({ fetch, ids: [, id], choice, hide }) => {
	const { subcategory, category, bands, count, week, dataDate, opening } = await loadSubcategory(fetch, id);
	const words = opening.map((part) => (typeof part === 'string' ? part : part.name)).join('');
	// As Bands.svelte opens, and then what someone changed there
	const spans = SPANS.filter((span) => bands?.shown[span]);
	const usual = spans.includes(52) ? 52 : spans.at(-1);
	const span = spans.find((span) => `${span}` === choice.period) ?? usual;
	const steady = !!usual && Math.min(...bands!.all.slice(-usual)) >= 300;
	const share = choice.measure ? choice.measure === 'share' : steady;
	const shown = span ? bands!.shown[span]! : [];
	const length = Math.min(span ?? 0, bands?.weeks ?? 0);
	const largest = shown.flatMap((id) => bands!.plugins.find((plugin) => plugin.id === id) ?? []);
	const cut = largest.map(({ id, name, color, weeks }) => ({
		id,
		name: readable(name) || id,
		color: colorOf(color),
		weeks: weeks.slice(-length)
	}));
	const rest = (bands?.all ?? [])
		.slice(-length)
		.map((all, i) => Math.max(0, all - cut.reduce((sum, { weeks }) => sum + (weeks[i] ?? 0), 0)));
	return {
		title: `${subcategory.name} in Obsidian`,
		line: words || subcategory.description,
		stat: week
			? {
					value: formatCompact(week),
					label: 'downloads this week',
					told: `${formatCompact(week)} downloads this week across ${plural(count, 'plugin')}`
				}
			: undefined,
		corner: `${plural(count, 'plugin')} in ${category.name}`,
		unit: share ? 'Share of each week’s downloads' : 'Weekly downloads',
		glow: cut[0]?.color,
		chart: cut.length
			? bandChart(
					seen(
						[
							...cut,
							...(rest.some((week) => week > 0)
								? [{ id: 'others', name: 'All others', color: '#5b6072', weeks: rest }]
								: [])
						],
						hide
					),
					{ from: toDate(toDay(dataDate) - 7 * (length - 1)), to: dataDate },
					share,
					formatCount,
					{ framed: !share }
				)
			: undefined
	};
};
const subcategoryApart: Maker = async (asked) => {
	const { twoByTwo: chart, subcategory, dataDate } = await loadSubcategory(asked.fetch, asked.ids[1]);
	if (!chart) return subcategoryPage(asked);
	return {
		title: chart.title,
		line: `${plural(chart.plugins.length, 'plugin')} in ${subcategory.name}, placed by what sets them apart`,
		corner: through(dataDate),
		glow: COLORS[0],
		chart: onPage(pageTwoByTwo(chart, undefined, asked.hide), twoByTwo(withGroups(chart, asked.hide), undefined, asked.hide))
	};
};

/* The homepage */

const explorer: Maker = async ({ fetch, choice, hide }) => {
	const home = await loadHome(fetch);
	const view = oneOf(EXPLORER_VIEWS, choice.view, 'downloads');
	const range = oneOf(EXPLORER_RANGES, choice.period, HOME_RANGE);
	const category = home.categories.find(({ id }) => id === choice.category) ?? home.categories[0];
	const data =
		category.id === home.opening.id && home.opening.periods[range]
			? home.opening
			: await readJson<ExplorerData>(fetch, `${PAGE_DATA_PATH}/explorer/${category.id}.json`);
	const { downloads, growing, new: added } = data.periods[range]!;
	const nameOf = (id: string) => readable(data.plugins[id].name) || id;
	const where = category.id === ALL ? 'Obsidian plugins' : `${category.name} plugins`;
	const draw = <T extends { id: string; color: number }>(
		all: T[],
		values: (line: T) => Values,
		note?: (line: T) => string,
		most = 6
	): NamedLine[] =>
		all.slice(0, most).map((line) => ({
			id: line.id,
			name: nameOf(line.id),
			color: colorOf(line.color),
			values: values(line),
			note: note?.(line)
		}));
	const isAll = range === 'all';
	const during = isAll ? 'of all time' : LAST[range];
	const span = (length: number) => ({
		from: (view === 'growing' ? growthDays : explorerDays)(range, data.end, length)[0],
		to: data.end
	});

	if (view === 'growing' && growing.lines.length) {
		const [first] = growing.lines;
		return {
			title: `The fastest growing ${where} ${during}`,
			line: `${nameOf(first.id)} went from ${formatCount(first.before)} to ${formatCount(first.now)} downloads in a typical week`,
			corner: `Growth in weekly downloads, ${through(data.end)}`,
			unit: `Growth in weekly downloads, where 1× is a typical week in ${isAll ? 'each plugin’s first three months' : `the ${RANGE_LENGTHS[range as Period]} before`}`,
			glow: colorOf(first.color),
			chart: onPage(
				lines(
					[
						...draw(seen(growing.lines, hide), ({ weeks }) => weeks, undefined, Infinity),
						...(growing.together && !hide.has('together')
							? [
									{
										id: 'together',
										name: category.id === ALL ? 'All plugins together' : 'The whole category',
										color: TOGETHER,
										values: growing.together,
										width: 1.5
									}
								]
							: [])
					],
					span(first.weeks.length),
					{
						format: (value) => `${value}×`,
						say: (value) => `${value.toFixed(value < 10 ? 1 : 0)}×`,
						step: 0.5,
						page: { dashed: 1 }
					}
				),
				lines(
					draw(
						seen(growing.lines, hide),
						({ weeks }) => weeks,
						// Where the line ends, which can differ from its typical week
						({ weeks }) => `${(weeks.findLast((week) => week !== null) ?? 0).toFixed(1)}×`
					),
					span(first.weeks.length),
					{
						format: (value) => `${value}×`,
						say: (value) => `${value.toFixed(2)}×`,
						step: 0.5
					}
				)
			)
		};
	}
	if (view === 'new' && added.lines.length) {
		const [first] = added.lines;
		const start = `${nameOf(first.id)} had ${formatCount(first.value)} downloads ${first.running.at(-1) === null ? 'since it arrived' : 'in its first three months'}`;
		const starts = (all: typeof added.lines, told = false) => {
			const beyond = offScale(all.map(({ id, running }) => ({ id, values: running })));
			return lines(
				draw(
					all,
					({ running }) => running,
					told ? ({ id }) => (beyond?.line.id === id ? `to ${formatCompact(beyond.reaches)}` : '') : undefined,
					Infinity
				),
				isAll ? START_SPAN : span(first.running.length),
				{ max: beyond?.top, page: beyond ? { leaves: { ...beyond, id: beyond.line.id } } : {} }
			);
		};
		return {
			title: isAll ? `The biggest launches of ${where}` : `The biggest new ${where} ${during}`,
			line: isAll ? start : `${nameOf(first.id)} leads the newcomers with ${formatCount(first.value)} downloads`,
			stat: {
				value: formatCount(added.compared ?? added.count),
				label: isAll ? 'plugins compared' : 'new plugins',
				told: isAll
					? `${start}, the most of ${plural(added.compared ?? added.count, 'plugin')} compared`
					: `${nameOf(first.id)} leads ${plural(added.count, 'new plugin')} with ${formatCount(first.value)} downloads`
			},
			corner: `Downloads ${isAll ? 'since arriving' : 'so far'}, ${through(data.end)}`,
			unit: isAll ? 'Total downloads in each plugin’s first three months' : 'Total downloads since each plugin arrived',
			glow: colorOf(first.color),
			chart: onPage(starts(seen(added.lines, hide)), starts(seen(added.lines, hide).slice(0, 6), true))
		};
	}
	if (view === 'total') {
		const { total } = data.periods[range]!;
		const { value, previous, weeks, running } = total;
		const isRunning = choice.measure === 'running';
		const what = isRunning ? 'Total downloads' : 'Weekly downloads';
		const values = isRunning ? running : weeks;
		const line = (shown: Values): NamedLine[] => [{ id: 'total', name: '', color: COLORS[0], values: shown }];
		const change = previous ? value / previous - 1 : null;
		return {
			title: category.id === ALL ? 'All Obsidian plugin downloads' : `All plugin downloads in ${category.name}`,
			line: `${formatAbout(value)} ${isAll ? 'so far' : during}${change === null ? '' : `, ${percentText(change)} compared with the ${RANGE_LENGTHS[range as Period]} before`}`,
			corner: `${what}, ${through(data.end)}`,
			unit: isRunning && !isAll ? 'Total downloads since the period began' : what,
			glow: COLORS[0],
			chart: onPage(
				lines(line(values), span(values.length), isAll || isRunning ? {} : { page: { split: halvesOf(range as Period) } }),
				lines(line(isAll || isRunning ? values : values.slice(values.length / 2)), span(isAll || isRunning ? values.length : values.length / 2))
			)
		};
	}
	const [first] = downloads;
	// Only the period itself, because a picture has no room to explain the one before it
	const isRunning = oneOf(['weeks', 'running'] as const, choice.measure, isAll ? 'running' : 'weeks') === 'running';
	const values = ({ weeks, running }: (typeof downloads)[number]) =>
		isRunning ? running : isAll ? weeks : weeks.slice(weeks.length / 2);
	const left = seen(downloads, hide);
	return {
		title: `The most downloaded ${where} ${during}`,
		line: first
			? `${nameOf(first.id)} leads with ${formatCount(first.value)} downloads${isAll ? '' : ` ${during}`}`
			: 'Nothing here has been counted yet',
		corner: `${isRunning ? 'Total downloads' : 'Weekly downloads'}, ${through(data.end)}`,
		unit: isRunning
			? isAll
				? 'Total downloads'
				: 'Total downloads since the period began'
			: 'Weekly downloads',
		glow: colorOf(first?.color ?? 0),
		chart:
			first &&
			onPage(
				isRunning
					? lines(draw(left, values, undefined, Infinity), span(values(first).length))
					: lines(
							draw(left, ({ weeks }) => weeks, undefined, Infinity).map((line, i) => ({ ...line, cut: left[i].cut })),
							span(first.weeks.length),
							isAll ? {} : { page: { split: halvesOf(range as Period) } }
						),
				lines(draw(left, values), span(values(first).length))
			)
	};
};

const use: Maker = async ({ fetch, choice }) => {
	const { inUse } = await loadHome(fetch);
	// A day that was frozen before the chart existed
	if (!inUse) throw error(404, 'This chart began on December 26, 2026');
	const range = oneOf(USE_RANGES, choice.period, USE_RANGE);
	return {
		title: USE_TITLE,
		line: describeUse(inUse.plugins, range, false),
		corner: `${formatCount(inUse.vaults[range])} public vaults${range === 'all' ? '' : `, updated in the last ${range === 'year' ? 'year' : '3 months'}`}`,
		glow: GREEN,
		chart: pageUse(inUse, range)
	};
};

const homePage: Maker = async (asked) => ({
	...(await explorer({ ...asked, choice: {}, hide: new Set() })),
	title: 'What everyone is downloading for Obsidian'
});

/* This week, new plugins and updates */

async function periodTiles(fetch: Fetch, kind: string, week: PeriodTiles, choice: ShareChoice) {
	const period = oneOf(PERIODS, choice.period, 'week');
	const shown =
		period === 'week' ? week : (await readJson<LongerPeriods>(fetch, `${PAGE_DATA_PATH}/periods/${kind}.json`))[period];
	return { tiles: shown.tiles, period, reach: changeReach(period) };
}
const during = (period: Period) => (period === 'week' ? 'this week' : LAST[period]);
const beside = (period: Period) => (period === 'week' ? 'the week before' : `the ${RANGE_LENGTHS[period]} before`);

const movers: Maker = async ({ fetch, choice }) => {
	const { changes, dataDate } = await loadThisWeek(fetch);
	const { tiles, period, reach } = await periodTiles(
		fetch,
		'movers',
		{ typical: changes.typical, tiles: changes.movers },
		choice
	);
	const best = (sign: number) =>
		tiles.filter(({ change }) => Math.sign(change ?? 0) === sign).sort((a, b) => b.value - a.value)[0] as
			| PeriodTile
			| undefined;
	const [up, down] = [best(1), best(-1)];
	return {
		title: `Which Obsidian plugins gained and lost the most ${during(period)}`,
		line: [
			up && `${up.name} gained ${formatCount(up.value)} downloads`,
			down && `${down.name} lost ${formatCount(down.value)}`
		]
			.filter(Boolean)
			.join(', and '),
		corner: `Obsidian plugins, ${through(dataDate)}`,
		unit: `Downloads gained and lost ${during(period)}, compared with ${beside(period)}`,
		chart: onPage(
			pageTiles(
				tiles.map((tile) => ({
					...tile,
					name: readable(tile.name) || tile.id,
					note: `${(tile.change ?? 0) > 0 ? '+' : '−'}${formatCount(tile.value)}`
				})),
				'tall',
				{ reach }
			),
			treemap(
				// The six biggest of each side, because smaller tiles have no room for a name
				[1, -1]
					.flatMap((sign) =>
						tiles
							.filter(({ change }) => Math.sign(change ?? 0) === sign)
							.sort((a, b) => b.value - a.value)
							.slice(0, 6)
					)
					.map(({ id, name, value, change }) => ({
						id,
						name: readable(name),
						value,
						change,
						note: `${(change ?? 0) > 0 ? '+' : '−'}${formatCount(value)}`
					})),
				{ sides: true, reach }
			)
		)
	};
};

const places: Maker = async ({ fetch, hide }) => {
	const { changes, dataDate } = await loadThisWeek(fetch);
	const { plugins, streak } = changes.places;
	const LAST_PLACE = 11;
	const weeks = plugins[0].ranks.length;
	return {
		title: `The ${plugins.length} most downloaded Obsidian plugins`,
		line:
			streak > 1
				? `${plugins[0].name} has led for ${streak} weeks in a row`
				: `${plugins[0].name} just took first place`,
		corner: `Rank by weekly downloads, ${through(dataDate)}`,
		glow: COLORS[0],
		chart: onPage(
			pagePlaces(plugins, dataDate, hide),
			lines(
				plugins.map(({ id, name, ranks }, i) => ({
					id,
					name: `${i + 1}. ${readable(name)}`,
					color: colorOf(i),
					values: ranks.map((rank) =>
						rank === null || hide.has(id) ? null : LAST_PLACE - Math.min(rank, LAST_PLACE) + 0.6
					)
				})),
				{ from: toDate(toDay(dataDate) - 7 * (weeks - 1)), to: dataDate },
				{
					max: LAST_PLACE,
					ticks: [],
					say: (value) => {
						const place = LAST_PLACE - (value - 0.6);
						return place >= LAST_PLACE ? 'Below 10th place' : `${ordinal(Math.round(place))} place`;
					}
				}
			)
		)
	};
};

const newest: Maker = async ({ fetch, hide }) => {
	const [{ changes, dataDate }, week] = await Promise.all([
		loadThisWeek(fetch),
		readJson<ThisWeek>(fetch, '/observatory/this-week.json')
	]);
	const kindOf = (date: string) => (date >= week.start ? 'orange' : 'blue');
	const left = changes.newest.filter(({ date }) => !hide.has(kindOf(date)));
	// Without any dot there would be no scale
	const plugins = left.length ? left : changes.newest;
	const has = (kind: string) => plugins.some(({ date }) => kindOf(date) === kind);
	const first = plugins.reduce((min, { date }) => (date < min ? date : min), dataDate);
	const [low, high] = [plugins[plugins.length - 1].downloads, plugins[0].downloads].map((value) =>
		Math.log10(Math.max(1, value))
	);
	const arrivedAt = (date: string) =>
		1 + ((toDay(date) - toDay(first)) / Math.max(1, toDay(dataDate) - toDay(first))) * 98;
	const added = week.weeks[week.weeks.length - 1].added;
	return {
		title: 'New Obsidian plugins from the last four weeks',
		line: 'This week’s arrivals are orange, and higher means more downloads',
		stat: added
			? {
					value: formatCount(added),
					label: 'new this week',
					told: `The ${formatCount(added)} that arrived this week are orange, and higher means more downloads`
				}
			: undefined,
		corner: through(dataDate),
		unit: 'Downloads this week',
		glow: COLORS[0],
		chart: onPage(
			pageScatter(
				plugins.map(({ name, id, date, downloads }) => ({
					id,
					name: readable(name) || id,
					downloads,
					x: arrivedAt(date),
					says: `${formatCount(downloads)} downloads this week, arrived on ${shortDate(date)}`,
					kind: kindOf(date)
				})),
				{ ...(has('orange') && { orange: 'Arrived this week' }), ...(has('blue') && { blue: 'Arrived earlier' }) },
				dateTicks(first, dataDate).map(({ date, label }) => [arrivedAt(date), label])
			),
			dots(
				plugins.map(({ name, id, date, downloads }) => ({
					id,
					says: `${formatCount(downloads)} downloads this week, since ${shortDate(date)}`,
					name: readable(name) || id,
					x: (toDay(date) - toDay(first)) / Math.max(1, toDay(dataDate) - toDay(first)),
					y: (Math.log10(Math.max(1, downloads)) - low) / Math.max(0.1, high - low),
					color: date >= week.start ? ORANGE : COLORS[0],
					radius: 7
				})),
				{ most: 14, size: 24 }
			)
		)
	};
};
const thisWeekTrends: Maker = async (asked) =>
	trendCard((await loadThisWeek(asked.fetch)).trends, 'Obsidian plugins', asked);

async function openNew({ fetch }: Asked) {
	const [page, week] = await Promise.all([loadNew(fetch), readJson<ThisWeek>(fetch, '/observatory/this-week.json')]);
	return {
		...page,
		week,
		added: week.weeks[week.weeks.length - 1].added ?? page.plugins.length
	};
}
const newPage: Maker = async (asked) => {
	const { plugins, added, dataDate } = await openNew(asked);
	return {
		title: `${formatCount(added)} new Obsidian plugins this week`,
		line: plugins[0]
			? `${plugins[0].name} leads them with ${formatCount(plugins[0].downloads)} downloads`
			: 'Updated daily',
		corner: through(dataDate),
		chart: newcomerLines(plugins, dataDate)
	};
};
function newcomerLines(plugins: Awaited<ReturnType<typeof loadNew>>['plugins'], end: string, hide = new Set<string>()) {
	const shown = plugins.slice(0, 7);
	const length = Math.max(2, ...shown.map(({ counts }) => counts.length));
	const later = `${length - 1} ${length === 2 ? 'day' : 'days'} later`;
	const leaders = plugins.filter(({ downloads }) => downloads > 0).slice(0, COLORS.length);
	// By days since each one's first count, and not by date
	const page = lines(
		seen(
			leaders.map(({ name, id, counts }, i) => ({
				id,
				name: readable(name) || id,
				color: colorOf(i),
				values: [...bridgedInside(counts), ...new Array(length - counts.length).fill(null)],
				width: 3
			})),
			hide
		),
		{ from: toDate(toDay(end) - length + 1), to: end },
		{
			format: formatCount,
			page: {
				headroom: 1.08,
				edges: true,
				round: true,
				labels: [
					[0, 'First count'],
					[length - 1, later]
				],
				heads: (i) => (i ? `${i} ${i === 1 ? 'day' : 'days'} later` : 'First count')
			}
		}
	);
	if (hide.size) return asPicture(page);
	return onPage(
		page,
		lines(
			shown.map(({ name, id, counts }, i) => ({
				id,
				name: readable(name) || id,
				color: colorOf(i),
				values: [...new Array(length - counts.length).fill(null), ...counts],
				note: undefined
			})),
			{ from: toDate(toDay(end) - length + 1), to: end }
		)
	);
}
const newcomers: Maker = async (asked) => {
	const { plugins, dataDate } = await openNew(asked);
	return {
		title: `${readable(plugins[0].name) || plugins[0].id} leads this week's new plugins`,
		line: 'Total downloads since each plugin arrived',
		unit: 'Total downloads',
		stat: {
			value: formatCount(plugins[0].downloads),
			label: 'downloads so far',
			told: `It has ${formatCount(plugins[0].downloads)} downloads so far, shown with the other most downloaded new plugins`
		},
		corner: through(dataDate),
		chart: newcomerLines(plugins, dataDate, asked.hide)
	};
};
const spread: Maker = async (asked) => {
	const { plugins, dataDate } = await openNew(asked);
	// Without the newest day, as on the page
	const counted = plugins
		.filter(({ date }) => date < dataDate)
		.map(({ downloads }) => downloads)
		.sort((a, b) => a - b);
	if (counted.length < 10) return newPage(asked);
	const middle = counted[Math.floor(counted.length / 2)];
	const STEP = 10;
	const bins = Array.from({ length: 11 }, (_, i) => i * STEP);
	const last = Math.min(20, Math.ceil(counted[counted.length - 1] / STEP));
	const sums = Array.from(
		{ length: last },
		(_, i) =>
			counted.filter((value) => (i === last - 1 ? value >= i * STEP : value >= i * STEP && value < (i + 1) * STEP))
				.length
	);
	return {
		title: `A typical new plugin gets ${formatCount(middle)} downloads`,
		line: `How many downloads this week's new Obsidian plugins have so far`,
		corner: through(dataDate),
		unit: 'Number of new plugins, by downloads so far',
		glow: COLORS[0],
		chart: onPage(
			pageColumns(
				bins.map(
					(from, i) => counted.filter((value) => value >= from && (i === bins.length - 1 || value < from + STEP)).length
				),
				{
					color: '#7c3aee',
					lit: { at: Math.min(bins.length - 1, Math.floor(middle / STEP)), pale: '#c4b5fe' },
					names: bins.map((from, i) =>
						i === bins.length - 1 ? `${from} downloads or more` : `${from} to ${from + STEP - 1} downloads`
					),
					labels: bins.map((from, i) => [i, `${from}${i === bins.length - 1 ? '+' : ''}`])
				}
			),
			bars(sums, {
				names: sums.map((_, i) =>
					i === last - 1 ? `${i * STEP} downloads or more` : `${i * STEP} to ${(i + 1) * STEP - 1} downloads`
				),
				highlight: [Math.min(last - 1, Math.floor(middle / STEP))],
				labels: sums.flatMap((_, i) =>
					i % 4 === 0 || i === last - 1
						? [[i, i === last - 1 ? `${i * STEP}+` : `${i * STEP}`] as [number, string]]
						: []
				)
			})
		)
	};
};
/** The ten colors of /new, in their order */
const KIND_TONES = [
	'#1d4ed8',
	'#0f766e',
	'#6d28d9',
	'#be185d',
	'#c2410d',
	'#075985',
	'#065f47',
	'#86198f',
	'#92400e',
	'#4338ca'
];
/** Categories by how many plugins each has, in the colors of the page */
const kindTiles = (categories: Array<{ id: string; name: string; value: number } & Tiled>) =>
	onPage(
		pageTiles(
			categories.map((tile) => ({ ...tile, note: formatCount(tile.value), change: null })),
			'flat',
			{ tones: KIND_TONES }
		),
		treemap(
			categories.map(({ id, name, value }) => ({
				id,
				name,
				value,
				note: formatCount(value),
				change: null
			})),
			{
				tones: ['#1d5fb0', '#9a4a1c', '#0b7a64', '#8a6410', '#94406a', '#1c7c31', '#6152b8', '#9c3f41']
			}
		)
	);
const kinds: Maker = async (asked) => {
	const { categories, added, dataDate } = await openNew(asked);
	return {
		title: `What this week's new plugins are for`,
		line: `Sized by the number of new plugins in each category`,
		stat: {
			value: formatCount(added),
			label: 'new plugins',
			told: `${plural(added, 'new plugin')}, sized by how many each category got`
		},
		corner: through(dataDate),
		chart: kindTiles(categories)
	};
};
const arrivals: Maker = async (asked) => {
	const { week, dataDate } = await openNew(asked);
	const range = oneOf(['half', 'year', 'all'] as const, asked.choice.period, 'year');
	const shown = week.weeks.slice({ half: -26, year: -52, all: 0 }[range]);
	const counts = shown.map(({ added }) => added);
	const over = { half: 'in the last six months', year: 'in the last year', all: 'since we began counting' }[range];
	const dates = { from: toDate(toDay(dataDate) - 7 * (shown.length - 1)), to: dataDate };
	return {
		title: 'New Obsidian plugins each week',
		line: `Plugins added to Obsidian’s list ${over}`,
		stat: {
			value: formatCount(counts[counts.length - 1] ?? 0),
			label: 'this week',
			told: `${formatCount(counts[counts.length - 1] ?? 0)} plugins arrived this week, shown with every other week ${over}`
		},
		corner: through(dataDate),
		unit: 'New plugins each week',
		chart: onPage(pageBars(counts, dates, { lit: counts.length - 1 }), bars(counts, { color: GREEN, dates }))
	};
};

const updatesPage: Maker = async ({ fetch }) => {
	const { count, plugins, waves, dataDate } = await loadUpdates(fetch);
	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	const [wave] = waves.filter(({ id }) => byId.has(id));
	const top = wave && byId.get(wave.id)!;
	return {
		title: `${formatCount(count)} Obsidian plugins got a new version this week`,
		line: top
			? `${top.name} went from ${formatCount(wave.before)} to ${formatCount(wave.after)} downloads a day after version ${top.version}`
			: 'See what each version changed',
		corner: through(dataDate),
		glow: COLORS[0],
		chart:
			top &&
			bars(top.daily, {
				highlight: top.releases,
				dates: {
					from: toDate(toDay(dataDate) - top.daily.length + 1),
					to: dataDate
				}
			})
	};
};
const wavesCard: Maker = async (asked) => {
	const { plugins, waves, dataDate } = await loadUpdates(asked.fetch);
	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	const shown = waves.flatMap((wave) => (byId.has(wave.id) ? [{ ...wave, ...byId.get(wave.id)! }] : []));
	if (!shown.length) return updatesPage(asked);
	return {
		title: 'What a new version does to downloads',
		line: 'The biggest jumps in daily downloads after a new version this week',
		corner: through(dataDate),
		glow: COLORS[0],
		unit: 'Daily downloads',
		chart: onPage(
			pageWaves(
				shown.map(({ before, after, ...plugin }) => ({
					...plugin,
					name: readable(plugin.name) || plugin.id,
					line: `${formatCount(after)} a day since ${formatDate(plugin.date, { month: 'short', day: 'numeric' })}, up from ${formatCount(before)}`
				})),
				dataDate
			),
			rows(
				shown.slice(0, 4).map(({ id, name, daily, before, after }, i) => ({
					id,
					name: readable(name),
					values: daily,
					note: percentText(after / before - 1),
					color: colorOf(i)
				}))
			)
		)
	};
};

/* Overviews */

/** What someone changed on the picture of all plugins, as in PluginSky.svelte */
async function skyState(
	{ fetch, choice }: Asked,
	{ heights, count, reviewed, top, years, dataDate }: Awaited<ReturnType<typeof loadSky>>,
	{ names, ids, weeks, arrived }: SkyPlugins
): Promise<Pick<Draft, 'title' | 'line' | 'corner' | 'chart'> | null> {
	const laid = pickFrom(['category', 'updated', 'stars', 'versions'] as const, choice.view) ?? 'arrival';
	const weekly = choice.measure === 'week';
	const asked = choice.at ? askedView(laid, choice.at, arrived) : null;
	if (laid === 'arrival' && !weekly && !asked) return null;
	const more = await readJson<SkyMore>(fetch, `${PAGE_DATA_PATH}/sky-more.json`);
	const highest = weekly ? Math.max(10, ...weeks.map((week) => week ?? 0)) : top;
	const all = weekly ? weeks.map((week) => (week === null ? -1 : skyHeight(week, highest, 1))) : unpackHeights(heights);
	const x = across(laid, count, more);
	const group = laid === 'category' ? more.categories.findIndex(({ id }) => id === choice.at) : -1;
	const view = asked ?? FULL;
	const closer = group >= 0 || !isFull(view);

	const levels =
		laid === 'arrival'
			? arrivalLevels({ count, reviewed, reviewDate: AUTOMATIC_REVIEW_DATE, years, arrived })
			: laid === 'category'
				? []
				: [FULL, view].map((view) => valueSpans(laid, more, view));
	const part = levels
		.flatMap((spans) => spans.filter(({ plain }) => !plain))
		.find((span) => partIn([span], view, laid === 'arrival' ? 1e-6 : 0.003) === 0);
	// The page draws a little more than the part itself, at every side
	const [aside, above] = [0.0175 * (view.x1 - view.x0), 0.046 * (view.y1 - view.y0)];
	const inside = all
		.map((_, at) => at)
		.filter((at) =>
			group >= 0
				? more.category[at] === group
				: part
					? x[at] >= part.x0 && x[at] < part.x1
					: !closer ||
						(all[at] >= 0 &&
							x[at] >= view.x0 - aside &&
							x[at] <= view.x1 + aside &&
							all[at] >= view.y0 - above &&
							all[at] <= view.y1 + above)
		)
		.sort((a, b) => all[a] - all[b]);
	const what =
		group >= 0
			? `have ${more.categories[group].name} as their main category`
			: (part?.what ??
				(laid === 'arrival' && inside.length
					? arrivedBetween(arrived[Math.min(...inside)], arrived[Math.max(...inside)])
					: 'in this part of the sky'));
	const nameOf = (at: number) => readable(names[at] ?? '') || ids[at];
	const best = inside.slice(-3).reverse().map(nameOf);
	const lines: Record<Arrangement, string> = {
		arrival: `Newer plugins are further right, and ones with more downloads${weekly ? ' this week' : ''} higher`,
		category: 'Each plugin is in the cluster of its main category, with the most downloaded in the middle',
		updated: 'Further right means a more recent version, and higher means more downloads',
		stars: 'Further right means more stars, and higher means more downloads',
		versions: 'Further right means more versions released on GitHub, and higher means more downloads'
	};
	return {
		title: closer
			? `${formatCount(inside.length)} ${inside.length === 1 ? 'plugin' : 'plugins'} ${inside.length === 1 ? what.replace(/^have /, 'has ') : what}`
			: laid === 'arrival'
				? `Every Obsidian plugin, by its downloads this week`
				: finding(laid, inside, more, { nameOf, weekly }),
		line:
			closer && best.length
				? `Most downloaded here${weekly ? ' this week' : ''}: ${best.length > 1 ? `${best.slice(0, -1).join(', ')} and ${best.at(-1)}` : best[0]}`
				: lines[laid],
		corner: through(dataDate),
		chart: asPicture(
			pageSky({
				heights: all,
				count,
				reviewed,
				top: highest,
				years,
				names,
				ids,
				state: { laid, more, arrived, view, cluster: group >= 0 ? choice.at : undefined, weekly }
			})
		)
	};
}
const skyPage: Maker = async (asked) => {
	const { fetch } = asked;
	const [sky, plugins] = await Promise.all([
		loadSky(fetch),
		readJson<SkyPlugins>(fetch, `${PAGE_DATA_PATH}/sky-plugins.json`)
	]);
	const changed = await skyState(asked, sky, plugins);
	if (changed) return { ...changed, stars: 0, glow: '#34d399' };
	const { heights, count, reviewed, top, years, dataDate } = sky;
	const { names, ids } = plugins;
	const all = unpackHeights(heights);
	// The most downloaded of both colors take turns, as on the page
	const ranked = all.map((_, at) => ({ at, name: names[at] ?? '' })).sort((a, b) => all[b.at] - all[a.at]);
	const [first, second] = [ranked.filter(({ at }) => at < reviewed), ranked.filter(({ at }) => at >= reviewed)];
	const named = new Map(
		ranked
			.flatMap((_, i) => [...first.slice(i, i + 1), ...second.slice(i, i + 1)])
			.slice(0, 40)
			.map(({ at, name }) => [at, readable(name)])
	);
	const star = (at: number): CardDot => ({
		id: ids[at],
		name: named.get(at) ?? '',
		silent: !named.get(at),
		x: at / Math.max(1, count - 1),
		y: all[at],
		color: at >= reviewed ? '#34d399' : '#c7d2fe',
		radius: named.has(at) ? 5 : 1 + 2.6 * all[at] ** 2
	});
	const stars = [...all.flatMap((_, at) => (named.has(at) ? [] : [star(at)])), ...[...named.keys()].map(star)];
	return {
		title: 'Every Obsidian plugin as a star',
		line: `Newer plugins are further right, more downloaded ones are higher, and green ones arrived since ${shortDate(AUTOMATIC_REVIEW_DATE)}`,
		corner: through(dataDate),
		stars: 0,
		glow: '#34d399',
		chart: onPage(
			pageSky({ heights: all, count, reviewed, top, years, names, ids }),
			dots(stars, { inset: [20, 22, 20, 14], most: 14, size: 24 })
		)
	};
};

const changeTiles = (tiles: PeriodTile[]) =>
	tiles.map((tile) => ({
		...tile,
		name: readable(tile.name) || tile.id,
		note: tile.change === null ? formatCompact(tile.value) : percentText(tile.change)
	}));
const categoriesPage: Maker = async ({ fetch, choice }) => {
	const { categories, typical, dataDate } = await loadCategories<CategoriesPageData>(fetch);
	const { tiles, period, reach } = await periodTiles(fetch, 'categories', { typical, tiles: categories }, choice);
	return {
		title: `What people add to Obsidian ${during(period)}`,
		line: `Green categories had more downloads than ${beside(period)}, and orange ones had fewer`,
		corner: through(dataDate),
		unit: `Downloads ${during(period)}`,
		chart: onPage(
			pageTiles(changeTiles(tiles), 'full', { reach }),
			treemap(
				tiles.map(({ id, name, value, change }) => ({
					id,
					name,
					value,
					change,
					note: change === null ? formatCompact(value) : `${formatCompact(value)}, ${percentText(change)}`
				})),
				{ reach }
			)
		)
	};
};
const GROWTH_DURING: Record<GrowthRange, string> = {
	half: 'in six months',
	year: 'in twelve months',
	'3-years': 'in three years',
	all: 'since 2020'
};
/** Without the gaps between two counts, as the bands go on there too */
const bridgedInside = (values: Values): Values => {
	const known = bridge(values);
	const [first, last] = [values.findIndex((value) => value !== null), values.findLastIndex((value) => value !== null)];
	return values.map((_, i) => (i < first || i > last ? null : known[i]));
};
const categoryGrowth: Maker = async ({ fetch, choice, hide }) => {
	const { growth } = await loadCategories<CategoriesPageData>(fetch);
	const { end, categories } = growth;
	const view = oneOf(GROWTH_VIEWS, choice.view, 'share');
	const range = oneOf(GROWTH_RANGES, choice.period, GROWTH_OPENING);
	const weeks = await readJson<GrowthWeeks>(fetch, `${PAGE_DATA_PATH}/periods/category-growth.json`);
	const steps = growthSteps(weeks, end, range, view);
	const [gained] = shareChanges(growthSteps(weeks, end, range));
	const usual = openingCategories(growth);
	const asked = choice.with?.split(',').filter((id) => id in weeks) ?? [];
	const colored = [...new Set([...asked, ...usual])].slice(0, usual.length);
	const shown = categories.filter(({ id }) => colored.includes(id));
	const rest = categories.filter(({ id }) => !colored.includes(id));
	const color = (id: string) => colorOf(colored.indexOf(id));
	const span = { from: steps.dates[0], to: end };
	const places = ranks(steps);
	const lowest = categories.length;
	const averaged = steps.size === 1 ? 'each week' : `as a ${steps.size}-week average`;
	const valuesOf = (id: string) =>
		view === 'rank' ? places[id].map((place) => (place === null ? null : lowest + 1 - place)) : steps.values[id];
	const quiet = hide.has('others')
		? undefined
		: { name: `${rest.length} others`, lines: rest.map(({ id }) => bridgedInside(valuesOf(id))) };
	return {
		title: `${categories.find(({ id }) => id === gained.id)!.name} went from ${shareText(gained.from)} to ${shareText(gained.to)} of plugin downloads ${GROWTH_DURING[range]}`,
		line: {
			share: 'Each category’s share of all Obsidian plugin downloads',
			downloads: 'Weekly downloads in each category of Obsidian plugins',
			rank: 'Categories of Obsidian plugins ranked by downloads'
		}[view],
		corner: through(end),
		unit: {
			share: `Share of all downloads, ${averaged}`,
			downloads: steps.size === 1 ? 'Weekly downloads' : `Weekly downloads, ${averaged}`,
			rank: `Rank among the ${lowest} categories by downloads`
		}[view],
		glow: COLORS[0],
		chart:
			view === 'share'
				? bandChart(
						seen(
							[
								...shown.map(({ id, name }) => ({ id, name, color: color(id), weeks: steps.values[id] })),
								{
									id: 'others',
									name: `${rest.length} others`,
									color: '#5b6072',
									weeks: steps.dates.map((_, i) =>
										steps.values[shown[0].id][i] === null
											? null
											: rest.reduce((sum, { id }) => sum + (steps.values[id][i] ?? 0), 0)
									)
								}
							],
							hide
						),
						span,
						true
					)
				: lines(
						seen(shown, hide).map(({ id, name }) => ({
							id,
							name,
							color: color(id),
							values: bridgedInside(valuesOf(id))
						})),
						span,
						view === 'rank'
							? {
									max: lowest + 0.6,
									ticks: [1, 5, 10, 15].map((place): [number, string] => [lowest + 1 - place, ordinal(place)]),
									say: (value) => ordinal(lowest + 1 - value),
									page: { quiet }
								}
							: { page: { quiet } }
					)
	};
};
const makersPage: Maker = async ({ fetch, choice }) => {
	const { tiles: week, typical, makers, dataDate } = await loadMakers(fetch);
	const { tiles, period, reach } = await periodTiles(fetch, 'makers', { typical, tiles: week }, choice);
	return {
		title: `The people behind Obsidian's plugins`,
		line: `The most downloaded makers ${during(period)}, out of ${formatCount(makers.filter(({ place }) => place).length)} with several plugins`,
		corner: through(dataDate),
		unit: `Downloads ${during(period)}`,
		chart: onPage(
			pageTiles(changeTiles(tiles), 'full', { reach }),
			treemap(
				tiles.map(({ id, name, value, change }) => ({
					id,
					name: readable(name),
					value,
					change,
					note: change === null ? formatCompact(value) : `${formatCompact(value)}, ${percentText(change)}`
				})),
				{ reach }
			)
		)
	};
};

const makerPage: Maker = async ({ fetch, ids: [login], choice, hide }) => {
	const maker = await loadMaker(fetch, login);
	const { name, plugins, total, rank, dataDate } = maker;
	const shown = plugins.slice(0, 4).filter(({ weekly }) => weekly.length > 1);
	// The period that MakerTimeline.svelte opens with
	const longest = Math.max(26, ...plugins.map(({ weekly }) => weekly.length));
	const young = plugins.filter(({ weekly }) => weekly.length <= 52).length;
	const usual = 2 * young > plugins.length ? Math.min(52, longest) : longest;
	const asked = pickFrom(['quarter', 'half', 'year', 'all'] as const, choice.period);
	const weeks = !asked ? usual : asked === 'all' ? longest : Math.min(RANGE_DAYS[asked] / 7, longest);
	const timeline = plugins.slice(0, 6).map((plugin) => ({
		...plugin,
		releases: hide.has('versions') ? [] : plugin.releases,
		name: readable(plugin.name) || plugin.id,
		note: plugin.total === null ? '' : `${formatCount(plugin.total)} in total`
	}));
	return {
		title: readable(name) || login,
		line:
			rank && rank.rank <= 100
				? `The ${rank.rank === 1 ? '' : `${ordinal(rank.rank)} `}most downloaded of ${formatCount(rank.of)} makers of Obsidian plugins this week`
				: plugins.length
					? `Makes ${plural(plugins.length, 'Obsidian plugin')}`
					: 'Maker of Obsidian plugins',
		stat: total
			? {
					value: formatCompact(total),
					label: 'total downloads',
					told: `${formatCompact(total)} total downloads across ${plural(plugins.length, 'plugin')}`
				}
			: undefined,
		corner: `Weekly downloads, ${through(dataDate)}`,
		glow: COLORS[0],
		unit: 'Weekly downloads, with each row on its own scale',
		chart: shown.length
			? onPage(
					pageTimeline(timeline, weeks, dataDate),
					rows(
						shown.map(({ name, id, weekly, total }, i) => ({
							id,
							name: readable(name) || id,
							values: weekly.slice(asked ? -weeks : -104),
							note: total === null ? '' : `${formatCompact(total)} in total`,
							color: colorOf(i)
						}))
					)
				)
			: undefined
	};
};
const makerCompare: Maker = async (asked) => {
	const maker = await loadMaker(asked.fetch, asked.ids[0]);
	if (!maker.compare) return makerPage(asked);
	return comparison(
		asked,
		maker.compare.own,
		readable(maker.compare.own.name),
		maker.compare.others,
		undefined,
		maker.dataDate,
		readable(maker.name) || asked.ids[0]
	);
};

const departedPage: Maker = async ({ fetch }) => {
	const { plugins, listDate } = await readJson<DepartedPluginsFile>(fetch, '/observatory/departed-plugins.json');
	const [year, month] = listDate.split('-').map(Number);
	const months = Array.from({ length: 24 }, (_, i) =>
		new Date(Date.UTC(year, month - 24 + i, 1)).toISOString().slice(0, 7)
	);
	const all = Object.values(plugins);
	const counts = months.map((month) => all.filter(({ lastListed }) => lastListed.startsWith(month)).length);
	return {
		title: `${formatCount(all.length)} plugins have left Obsidian's list`,
		line: 'How many left in each month',
		corner: through(listDate),
		unit: 'Plugins that left each month',
		glow: COLORS[1],
		chart: onPage(
			pageColumns(counts, {
				color: GREEN,
				reach: 0.85,
				names: months.map((month) => formatDate(`${month}-01`, { month: 'long', year: 'numeric' })),
				labels: [0, months.length - 1].map((i) => [
					i,
					formatDate(`${months[i]}-01`, { month: 'short', year: 'numeric' })
				])
			}),
			bars(counts, {
				color: COLORS[1],
				names: months.map((month) => formatDate(`${month}-01`, { month: 'long', year: 'numeric' })),
				labels: months.flatMap((month, i) =>
					i % 6 === 5 ? [[i, formatDate(`${month}-01`, { month: 'short', year: 'numeric' })] as [number, string]] : []
				)
			})
		)
	};
};

/* The boom in new plugins */

const boomCard =
	(chart?: 'projects' | 'ai' | 'queue' | 'kit'): Maker =>
	async ({ fetch, choice, hide }) => {
		const boom = await loadBoom(fetch);
		const { months } = boom;
		const dates = {
			from: `${months[0]}-01`,
			to: `${months[months.length - 1]}-01`
		};
		const corner = `Through ${formatDate(dates.to, { month: 'long', year: 'numeric' })}`;
		const obsidian = boom.projects.find(({ id }) => id === 'obsidian')!;
		if (chart === 'ai')
			return {
				title: 'More plugin code credits an AI tool',
				line: 'Share of public code changes for Obsidian plugins that name one as co-author',
				stat:
					boom.creditedNow === null
						? undefined
						: {
								value: `${Math.round(boom.creditedNow * 100)}%`,
								label: 'last three months',
								told: `${Math.round(boom.creditedNow * 100)}% of public code changes in the last three months name one as co-author`
							},
				corner,
				glow: COLORS[0],
				unit: 'Share of code changes that credit an AI tool',
				chart: onPage(
					lines([{ name: 'Credit an AI tool', color: COLORS[0], values: boom.credited, width: 2.5 }], dates, {
						format: (value) => `${+(value * 100).toFixed(1)}%`,
						step: 0.01
					}),
					mountain(
						boom.credited.map((share) => (share === null ? null : share * 100)),
						dates,
						{ color: COLORS[0], format: (value) => `${value.toFixed(1)}%` }
					)
				)
			};
		if (chart === 'kit') {
			const growth = yearlyGrowth(boom.kit);
			return {
				title: `Obsidian's developer kit is booming`,
				line: 'Monthly downloads of the package that people build plugins with',
				stat: growth
					? {
							value: times(growth),
							label: "last year's number",
							told: `${times(growth)} last year's monthly downloads of the package that people build plugins with`
						}
					: undefined,
				corner,
				glow: COLORS[2],
				unit: 'Monthly downloads of the obsidian package on npm',
				chart: onPage(
					lines([{ name: 'Downloads', color: COLORS[2], values: boom.kit, width: 2.5 }], dates),
					mountain(boom.kit, dates, { color: COLORS[2] })
				)
			};
		}
		if (chart === 'queue')
			return {
				title: `Obsidian's list makes the boom look bigger`,
				line: 'New plugins each month, with a peak in May 2026 when Obsidian cleared a long queue',
				corner,
				glow: COLORS[1],
				unit: 'New plugins or projects each month',
				chart: onPage(
					lines(
						[
							{ id: 'listed', name: "Added to Obsidian's list", color: COLORS[1], values: boom.listed, width: 2.5 },
							{ id: 'obsidian', name: 'New projects on GitHub', color: COLORS[0], values: obsidian.values, width: 2.5 }
						].filter(({ id }) => !hide.has(id)),
						dates,
						{ page: { marked: months.indexOf(AUTOMATIC_REVIEW_DATE.slice(0, 7)) / Math.max(1, months.length - 1) } }
					),
					lines(
						[
							{ id: 'listed', name: "Obsidian's list", color: COLORS[1], values: boom.listed },
							{
								id: 'obsidian',
								name: 'GitHub projects',
								color: COLORS[0],
								values: obsidian.values
							}
						].filter(({ id }) => !hide.has(id)),
						dates
					)
				)
			};
		const [from, to] = [15, 13].map((ago) =>
			formatDate(`${months[months.length - ago]}-01`, { month: 'short', year: 'numeric' })
		);
		const firstMonths = `${from.replace(/ \d+$/, '')} to ${to}`;
		const relative = (values: Values) => {
			const base = values.slice(-15, -12).filter((value): value is number => value !== null);
			const average = base.reduce((sum, value) => sum + value, 0) / Math.max(1, base.length);
			return values.map((value) => (value === null || !average ? null : value / average));
		};
		const plain = choice.measure === 'projects';
		const drawn = (told: boolean) =>
			lines(
				seen(
					boom.projects.map(({ id, name, values }, i) => {
						const growth = yearlyGrowth(values);
						return {
							id,
							name,
							color: colorOf(i),
							values: plain ? values : relative(values),
							main: id === 'obsidian',
							width: id === 'obsidian' ? 4 : 2.5,
							...(told && { note: growth ? `, ${times(growth)} as many` : ', no fair comparison' })
						};
					}),
					hide
				),
				dates,
				plain ? {} : { format: (value) => `${value}×`, say: (value) => `${value.toFixed(1)}×` }
			);
		return {
			title: boomHeadline(yearlyGrowth(obsidian.values)),
			line: plain
				? 'New public GitHub projects for each tool, month by month'
				: 'How much the number of new GitHub projects grew within a year',
			corner,
			unit: plain ? 'New public GitHub projects each month' : `New projects each month, where ${firstMonths} is 1×`,
			glow: COLORS[0],
			chart: onPage(drawn(true), drawn(false))
		};
	};

/* Plugins that aren't in the store */

const unlistedPage: Maker = async ({ fetch }) => {
	const data = await loadUnlisted(fetch);
	const plugins = charted(data);
	const first = Math.min(...plugins.map(({ released }) => toDay(released)));
	const [low, high] = [plugins[plugins.length - 1].stars, plugins[0].stars].map(Math.log10);
	const key = [
		{ name: 'Described as a beta', color: ORANGE },
		{ name: 'Others', color: COLORS[0] }
	];
	const drawn = dots(
		plugins.map(({ repo, name, stars, released, beta }) => ({
			id: repo,
			says: `${plural(stars, 'star')}, released ${shortDate(released)}`,
			name: readable(name) || repo,
			x: (toDay(released) - first) / Math.max(1, toDay(data.checkedAt) - first),
			y: (Math.log10(stars) - low) / Math.max(0.1, high - low),
			color: beta ? ORANGE : COLORS[0],
			radius: 7
		})),
		{ inset: [50, 26, 60, 34] }
	);
	return {
		title: `${formatCount(data.plugins.length)} Obsidian plugins that aren't in the store`,
		line: 'Higher means more stars on GitHub, and further right means a more recent release',
		corner: through(data.checkedAt),
		glow: COLORS[0],
		chart: (box) => (drawing.focus ? drawn(box) : placeKey(key, box, '', true) + drawn(below(box, keyHeight(key))))
	};
};

const unlistedKinds: Maker = async ({ fetch }) => {
	const { categories, plugins, checkedAt } = await loadUnlisted(fetch);
	return {
		title: `What the plugins outside Obsidian's store are for`,
		line: `Sized by the number of plugins in each category`,
		stat: {
			value: formatCount(plugins.length),
			label: 'plugins',
			told: `${plural(plugins.length, 'plugin')}, sized by how many each category has`
		},
		corner: through(checkedAt),
		chart: kindTiles(categories)
	};
};

/* Themes by color */

const themesPage: Maker = async ({ fetch, ids: [color] }) => {
	const { themes, total } = await loadThemes(fetch, 'themes');
	const family = families.find(({ id }) => id === color);
	if (color && !family) throw error(404, `No such color: ${color}`);
	return {
		title: family ? `${family.name} Obsidian themes` : `${formatCount(total)} Obsidian themes by color`,
		line: 'The most downloaded ones, each in its main color and larger with more downloads',
		glow: family?.sample ?? '#8b5cf6',
		stars: 60,
		unit: `Each dot is one of the ${themes.length} most downloaded`,
		chart: onPage(pageThemes(themes, family), (box) => {
			const length = drawing.width - 100;
			const size = length / 1100;
			const { dots: placed, reach } = placeDots(themes, {
				length,
				largest: 62 * size,
				smallest: Math.max(3.5, 5 * size),
				gray: 210 * size
			});
			const scale = Math.min(1, (box.height - 20) / (2 * reach));
			return dots(
				placed.map(({ theme, along, across, radius }) => ({
					name: readable(theme.name),
					says: theme.downloads === null ? 'No count' : `${formatCount(theme.downloads)} downloads`,
					x: 0.5 + (along / length - 0.5) * scale,
					y: 0.5 - (across * scale) / (box.height - 20),
					radius: (radius * scale) / dotScale(),
					color: !family || theme.family === family.id ? (theme.color ?? '#6b7080') : '#23263a'
				})),
				{ inset: [50, 10, 50, 10], most: 0 }
			)(box);
		})
	};
};

/** One theme, as a note drawn in its colors */
const themePage: Maker = async ({ fetch, ids: [id] }) => {
	const { theme } = await loadTheme(fetch, id);
	const looks = [theme.dark, theme.light].flatMap((packed) => (packed ? [unpack(packed)] : []));
	return {
		title: readable(theme.name),
		line: `Obsidian theme by ${theme.author} · ${modesText(theme.modes)}`,
		// Its own color can be too dark to read on the night sky
		glow: families.find(({ id }) => id === theme.family)?.sample ?? '#8b5cf6',
		stars: 60,
		...(theme.downloads && {
			stat: {
				value: formatCompact(theme.downloads),
				label: 'downloads',
				told: `${formatCompact(theme.downloads)} downloads of a theme by ${theme.author}`
			}
		}),
		...(looks.length && {
			chart: ({ y, height }: Box) => {
				const width = (WIDTH - 2 * MARGIN) / looks.length;
				const bar = (x: number, line: number, length: number, fill: string) =>
					`<rect x="${x}" y="${y + 40 + line * 34}" width="${length}" height="9" rx="4.5" fill="${fill}"/>`;
				const windows = looks.map((look, i) => {
					const left = MARGIN + i * width;
					const words = left + 210;
					return [
						`<rect x="${left}" y="${y}" width="${width}" height="${height}" fill="${look.page}"/>`,
						`<rect x="${left}" y="${y}" width="170" height="${height}" fill="${look.side}"/>`,
						...[100, 72, 118, 86, 104, 64].map((length, line) => bar(left + 24, line, length, look.sideText)),
						text(words, y + 66, 'A heading', { size: 38, weight: 'Bold', fill: look.heading }),
						text(words, y + 112, 'Text, a', { size: 25, fill: look.text }),
						text(words + textWidth('Text, a ', 25), y + 112, 'link', { size: 25, fill: look.link }),
						text(words + textWidth('Text, a link ', 25), y + 112, '#tag', { size: 25, fill: look.tag }),
						...[0.82, 0.7, 0.76].map((share, line) => bar(words, line + 3.2, (width - 250) * share, look.text))
					].join('');
				});
				return `<clipPath id="window"><path d="M${MARGIN} ${y + height + 20}V${y + 18}a18 18 0 0 1 18-18h${WIDTH - 2 * MARGIN - 36}a18 18 0 0 1 18 18V${y + height + 20}z"/></clipPath><g clip-path="url(#window)">${windows.join('')}</g>`;
			}
		})
	};
};

/* Words */

const guidePage: Maker = async (asked) => {
	const { fetch, dates } = asked;
	const [slug] = asked.ids;
	const guide = guides.find((guide) => guide.slug === slug);
	if (!guide) throw error(404, `No such guide: ${slug}`);
	if (slug === 'falling-downloads') return fallingWeeks(asked);
	if (slug === 'fastest-growing-categories') {
		return categoryGrowth({ ...asked, choice: { ...asked.choice, period: 'year' } });
	}
	const compared = (
		await Promise.all(guide.plugins.slice(0, 6).map((id) => loadPlugin(fetch, id).catch(() => null)))
	).flatMap((plugin) => (plugin?.next?.self ? [plugin.next.self] : []));
	const end = dates[dates.length - 1];
	if (compared.length < 2) return { title: guide.title, line: guide.answer, corner: 'Guide' };
	return {
		title: guide.title,
		line: `Weekly downloads of the ${compared.length === 2 ? 'two ' : ''}plugins it compares`,
		corner: 'Guide',
		glow: COLORS[0],
		chart: lines(
			compared.map(({ id, name, weeks }, i) => ({
				name: readable(name) || id,
				color: colorOf(i),
				values: [...new Array(Math.max(0, HALF_YEAR - weeks.length)).fill(null), ...weeks]
			})),
			{ from: toDate(toDay(end) - 7 * (HALF_YEAR - 1)), to: end }
		)
	};
};
const fallingWeeks: Maker = async () => {
	const { weeks } = fallingNumbers;
	return {
		title: guides.find(({ slug }) => slug === 'falling-downloads')!.title,
		line: 'Most of what looks like a fall is automated requests that stopped in November',
		corner: 'Weekly downloads of all plugins',
		chart: onPage(
			pageStacks(
				[
					{ name: 'Other downloads', color: GREEN, values: weeks.map(({ total, middle }) => total - middle) },
					{ name: 'Automated requests, estimated', color: '#fb923d', values: weeks.map(({ middle }) => middle) }
				],
				{ from: weeks[0].end, to: weeks[weeks.length - 1].end },
				weeks.flatMap(({ end }, i): Array<[number, string]> => {
					const month = (date: string) => formatDate(date, { month: 'short' });
					return i && month(end) !== month(weeks[i - 1].end) ? [[i, month(end)]] : [];
				})
			),
			bandChart(
				[
					{
						id: 'other',
						name: 'Other downloads',
						color: GREEN,
						weeks: weeks.map(({ total, middle }) => total - middle)
					},
					{
						id: 'automated',
						name: 'Automated requests, estimated',
						color: ORANGE,
						weeks: weeks.map(({ middle }) => middle)
					}
				],
				{ from: weeks[0].end, to: weeks[weeks.length - 1].end },
				false
			)
		)
	};
};
const fallingSeasons: Maker = async () => {
	const { seasons } = fallingNumbers;
	const seasonEnd = toDate(toDay('2026-11-03') + 7 * (seasons[0].weeks.length - 1));
	return {
		title: 'How downloads change at the end of each year',
		line: 'Weekly downloads of all Obsidian plugins, compared with the middle of November',
		corner: 'November to January',
		unit: 'Weekly downloads without automated requests, where mid-November is 100',
		chart: onPage(
			lines(
				seasons.map(({ year, weeks }, i) => {
					const base = ((weeks[2]?.people ?? 0) + (weeks[3]?.people ?? 0)) / 2;
					const newest = i === seasons.length - 1;
					return {
						name: `${year}`,
						color: newest ? '#047858' : ['#5b6072', COLORS[3], COLORS[0], COLORS[4]][i % 4],
						values: bridgedInside(weeks.map((week) => (week ? (week.people / base) * 100 : null))),
						main: newest,
						width: newest ? 4 : 2
					};
				}),
				{ from: '2026-11-03', to: seasonEnd },
				{
					max: 145,
					ticks: [50, 100].map((value): [number, string] => [value, `${value}`]),
					say: (value) => `${Math.round(value)}`,
					page: {
						labels: seasons[0].weeks.flatMap(
							(_, i): Array<[number, string]> =>
								i % 2 ? [] : [[i, formatDate(toDate(toDay('2026-11-03') + 7 * i), { month: 'short', day: 'numeric' })]]
						)
					}
				}
			),
			lines(
				seasons.map(({ year, weeks }, i) => {
					// The two weeks that the guide measures every year against
					const base = ((weeks[2]?.people ?? 0) + (weeks[3]?.people ?? 0)) / 2;
					return {
						name: `${year}`,
						color: i === seasons.length - 1 ? GREEN : ['#8a90a2', COLORS[3], COLORS[0], COLORS[4]][i % 4],
						values: weeks.map((week) => (week ? (week.people / base) * 100 : null)),
						main: i === seasons.length - 1
					};
				}),
				{ from: '2026-11-03', to: seasonEnd },
				{ format: (value) => `${value}%`, say: (value) => `${Math.round(value)}%` }
			)
		)
	};
};

const loadoutPage: Maker = async ({ ids: [id] }) => {
	const person = people.find((person) => person.id === id);
	if (!person) throw error(404, `No such loadout: ${id}`);
	const tools = [...new Set(person.uses.map(({ tool }) => readable(tool)))]
		.filter((tool) => tool.length < 26)
		.slice(0, 14);
	return {
		title: `What ${person.name} uses with Obsidian`,
		line: person.summary,
		corner: 'Loadout',
		glow: COLORS[6],
		chart: chips(tools)
	};
};
const visitorLoadoutPage: Maker = async ({ fetch, ids: [login] }) => {
	const { who, purpose, plugins, explained, others } = await loadLoadout(fetch, login);
	const names = [...explained, ...others.flatMap(({ plugins }) => plugins)]
		.map(({ id, name }) => readable(name ?? id))
		.filter((name) => name.length < 26);
	return {
		title: `What ${who} uses in Obsidian`,
		line: purpose ? readable(purpose) : `${plugins} plugins, and why`,
		corner: 'Loadout',
		glow: COLORS[6],
		chart: chips(names.slice(0, 16))
	};
};
const loadoutsPage: Maker = async ({ fetch }) => {
	const { vaults, plugins } = await loadVaults(fetch);
	return {
		title: `See inside ${vaults.length} Obsidian vaults`,
		line: 'Each column is a vault that someone shared, and a dot is a plugin it runs',
		corner: 'Loadouts',
		glow: COLORS[6],
		chart: vaultDots(vaults, plugins)
	};
};
const vaultPage: Maker = async ({ fetch, ids: [id] }) => {
	const { vault, groups } = await loadVault(fetch, id);
	const names = groups
		.flatMap(({ plugins }) => plugins)
		.sort((a, b) => b.count - a.count)
		.map(({ name }) => readable(name))
		.filter((name) => name.length < 26);
	return {
		title: `See inside ${readable(vault.name)}`,
		line: readable(vault.about),
		corner: 'Shared vault',
		glow: COLORS[6],
		chart: chips(names.slice(0, 16))
	};
};

/** The chart on /loadouts, with as many rows and columns as can be read in a chat */
const vaultDots = (vaults: VaultsPageData['vaults'], plugins: VaultsPageData['plugins']) => (box: Box) => {
	const rows = plugins.slice(0, 9);
	const columns = [...vaults].sort((a, b) => b.stars - a.stars).slice(0, 36).sort((a, b) => vaults.indexOf(a) - vaults.indexOf(b));
	const from = 330;
	const [wide, high] = [(WIDTH - 50 - from) / columns.length, (box.height - 10) / rows.length];
	const radius = Math.min(wide, high) * 0.41;
	return rows
		.map(({ name }, row) => {
			const y = box.y + (row + 0.5) * high;
			return (
				text(56, y + 9, shorten(readable(name), from - 76, 27), { size: 27 }) +
				columns
					.map(({ runs }, i) => {
						const on = runs.includes(row);
						return `<circle cx="${(from + (i + 0.5) * wide).toFixed(1)}" cy="${y.toFixed(1)}" r="${(on ? radius : 2).toFixed(1)}" fill="${on ? GREEN : FAINT}"/>`;
					})
					.join('')
			);
		})
		.join('');
};

/** Names as colorful labels in rows */
const chips = (names: string[]) => (box: Box) => {
	// A few names are drawn larger, so that they fill the picture
	const size = names.length < 8 ? 46 : 34;
	const tall = size * 1.95;
	let [x, y] = [56, box.y + 16];
	return names
		.map((name, i) => {
			const width = textWidth(name, size, 'Bold') + size * 1.5;
			if (x + width > 1144) [x, y] = [56, y + tall + 16];
			const at = x;
			x += width + 16;
			if (y + tall > 616) return '';
			const color = colorOf(i);
			return (
				`<rect x="${at}" y="${y}" width="${width.toFixed(0)}" height="${tall}" rx="${tall / 2}" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="2.5"/>` +
				text(at + width / 2, y + tall / 2 + size * 0.35, name, {
					size,
					weight: 'Bold',
					fill: INK,
					anchor: 'middle'
				})
			);
		})
		.join('');
};

/** Every plugin as a star, behind words. One of them can be ringed and named. */
async function starfield(fetch: Fetch, own?: { id: string; name: string }): Promise<string> {
	const [{ heights, count, reviewed }, { ids }] = await Promise.all([
		loadSky(fetch),
		own ? readJson<SkyPlugins>(fetch, `${PAGE_DATA_PATH}/sky-plugins.json`) : { ids: [] as string[] }
	]);
	const at = own ? ids.indexOf(own.id) : -1;
	const box = { x: 0, y: 400, width: 1200, height: 230 };
	const all = unpackHeights(heights);
	const star = (i: number, main = false): CardDot => ({
		name: main ? own!.name : '',
		silent: !main,
		x: i / Math.max(1, count - 1),
		y: all[i],
		color: main ? ORANGE : i >= reviewed ? '#34d399' : '#c7d2fe',
		radius: main ? 8 : 1 + 2.6 * all[i] ** 2,
		main
	});
	const inset: [number, number, number, number] = [16, 0, 16, 14];
	const others = dots(
		all.map((_, i) => star(i)),
		{ inset }
	)(box);
	return `<g opacity="0.6">${others}</g>${at < 0 ? '' : dots([star(at, true)], { inset })(box)}`;
}
const wordPage: Maker = async ({ fetch, ids: [path] }) => {
	const page = navGroups.flatMap(({ pages }) => pages).find((page) => page.path === path);
	if (!page) throw error(404, `No such page: ${path}`);
	return {
		title: page.label,
		line: page.about,
		corner: 'Each star is an Obsidian plugin',
		stars: 60,
		behind: await starfield(fetch)
	};
};
const awardMonthPage: Maker = async ({ fetch, ids: [month] }) => {
	const { awards } = await loadAwardMonth(fetch, month);
	return {
		title: `The most downloaded plugins of ${monthName(month)}`,
		line: `The winners in ${formatCount(awards.length)} categories and subcategories`,
		corner: 'Awards',
		stars: 60,
		behind: await starfield(fetch)
	};
};
const awardPage: Maker = async ({ fetch, ids: [month, field] }) => {
	const { award } = await loadAward(fetch, month, field);
	const [winner] = award.places;
	return {
		title: winner.name,
		line: `${awardTitle(award.job)}, ${monthName(month)}`,
		stat: {
			value: formatCompact(winner.downloads),
			label: 'downloads',
			told: `${awardTitle(award.job)}, ${monthName(month)}, with ${formatCompact(winner.downloads)} downloads`
		},
		corner:
			award.downloads.length < award.plugins
				? `The top ${award.downloads.length} of ${formatCount(award.plugins)} plugins as stars`
				: `Each star is one of ${award.plugins} plugins`,
		glow: AWARD_GLOW,
		stars: 0,
		chart: ({ x, y, width, height }) =>
			arrangeStars(`${month} ${award.name}`, award.downloads, {
				width,
				height,
				big: 26,
				small: 2,
				ring: 56,
				winner: { x: [0.4, 0.6], y: [0.4, 0.55] }
			})
				.map((star, i) => {
					const at = `cx="${(x + star.x).toFixed(1)}" cy="${(y + star.y).toFixed(1)}"`;
					return i
						? `<circle ${at} r="${star.radius.toFixed(1)}" fill="#e4ebff" opacity="${(0.4 + 0.55 * Math.min(1, star.share * 30)).toFixed(2)}"/>`
						: `<circle ${at} r="56" fill="none" stroke="${AWARD_GLOW}" stroke-width="3"/><circle ${at} r="26" fill="#fff6dc"/>`;
				})
				.join('')
	};
};
const AWARD_GLOW = '#ffb84d';
const guidesPage: Maker = async () => ({
	title: 'Which plugin should you use?',
	line: `${formatCount(guides.filter(({ short }) => !short).length)} guides that compare Obsidian plugins for common jobs`,
	corner: 'Guides',
	chart: chips(guides.map(({ slug }) => GUIDE_JOBS[slug]).filter(Boolean))
});
/** Short names for the picture */
const GUIDE_JOBS: Record<string, string> = {
	sync: 'Sync',
	'ai-plugins': 'AI',
	'task-management': 'Tasks',
	'daily-notes': 'Daily notes',
	kanban: 'Kanban',
	crm: 'CRM',
	zotero: 'Zotero',
	flashcards: 'Flashcards',
	templates: 'Templates',
	'publish-notes': 'Publishing',
	'drawing-and-canvas': 'Drawing',
	'mind-maps': 'Mind maps',
	'working-together': 'Working together',
	'tabletop-games': 'D&D',
	'second-brain': 'Second brain',
	research: 'Research',
	export: 'PDF and Word',
	'managing-projects': 'Projects'
};

/** A plugin that the site blocks gets no numbers here either */
const leftOut: Maker = async (asked) => ({
	corner: 'Each star is an Obsidian plugin',
	stars: 60,
	behind: await starfield(asked.fetch),
	title: readable((await loadBlocked(asked.fetch))[asked.ids[0]]?.name ?? asked.ids[0]),
	line: 'Observatory leaves this plugin out of its lists and numbers, for the reasons on its page'
});

/** Pages by address, and the charts on them. A page without a match gets its name in the menu. */
const PAGES: Array<[page: RegExp, own: Maker, charts?: Record<string, Maker>]> = [
	[/^\/$/, homePage, { explorer, use }],
	[/^\/this-week$/, movers, { movers, places, newest, trends: thisWeekTrends }],
	[
		/^\/leaders$/,
		leadersPage,
		{
			trends: leadersPage,
			replay: async (asked) => replayAs(asked, 'all', (await loadLeaders(asked.fetch)).replay, 'Obsidian plugins')
		}
	],
	[/^\/plugins$/, skyPage, { sky: skyPage }],
	[/^\/categories$/, categoriesPage, { map: categoriesPage, growth: categoryGrowth }],
	[/^\/makers$/, makersPage, { map: makersPage }],
	[/^\/unlisted$/, unlistedPage, { kinds: unlistedKinds, stars: unlistedPage }],
	[/^\/new$/, newPage, { newcomers, spread, kinds, weeks: arrivals }],
	[/^\/updates$/, updatesPage, { waves: wavesCard }],
	[/^\/departed$/, departedPage, { months: departedPage }],
	[
		/^\/boom$/,
		boomCard(),
		{
			projects: boomCard('projects'),
			ai: boomCard('ai'),
			queue: boomCard('queue'),
			kit: boomCard('kit')
		}
	],
	[/^\/themes$/, themesPage, { colors: themesPage }],
	[/^\/themes\/([^/]+)$/, (asked) => (families.some(({ id }) => id === asked.ids[0]) ? themesPage : themePage)(asked)],
	[/^\/guides$/, guidesPage],
	[/^\/guides\/([^/]+)$/, guidePage, { weeks: fallingWeeks, seasons: fallingSeasons }],
	[/^\/awards\/([^/]+)$/, awardMonthPage],
	[/^\/awards\/([^/]+)\/([^/]+)$/, awardPage],
	[/^\/loadouts$/, loadoutsPage],
	[/^\/loadouts\/([^/]+)$/, loadoutPage],
	[/^\/loadouts\/from\/([^/]+)$/, visitorLoadoutPage],
	[/^\/loadouts\/vaults\/([^/]+)$/, vaultPage],
	[
		/^\/plugins\/([^/]+)$/,
		pluginPage,
		{
			downloads: pluginDownloads,
			versions: pluginVersions,
			compare: pluginCompare,
			together: pluginTogether,
			map: pluginMap,
			maker: pluginMaker
		}
	],
	[
		/^\/plugins\/([^/]+)\/changes$/,
		async (asked) => {
			const card = await pluginVersions(asked);
			const { name } = await openPlugin(asked);
			return { ...card, title: `What changed in ${name}` };
		}
	],
	[/^\/makers\/([^/]+)$/, makerPage, { timeline: makerPage, compare: makerCompare }],
	[
		/^\/categories\/([^/]+)(?:\/all)?$/,
		categoryPage,
		{
			trends: categoryTrends,
			apart: categoryApart,
			replay: async (asked) => {
				const { category, replay } = await openCategory(asked);
				return replayAs(asked, category.id, replay, `${category.name} plugins`);
			}
		}
	],
	[/^\/categories\/([^/]+)\/([^/]+)$/, subcategoryPage, { bands: subcategoryPage, apart: subcategoryApart }]
];

export async function cardFor(
	fetch: Fetch,
	page: string,
	chart?: string,
	choice: ShareChoice = {},
	dates = loadDates()
): Promise<Card> {
	const [pattern, own, charts] = PAGES.find(([pattern]) => pattern.test(page)) ?? [/^.*$/, wordPage];
	const ids = pattern.exec(page)!.slice(1);
	const isPlugin = page.startsWith('/plugins/');
	const make = isPlugin && blockedPlugins.has(ids[0]) ? leftOut : chart ? charts?.[chart] : own;
	if (!make) throw error(404, `No such chart: ${page} ${chart}`);
	const draft = await make({
		fetch,
		ids: make === wordPage ? [page] : ids,
		choice,
		hide: readHidden(choice),
		dates
	});
	return { seed: page, alt: `${draft.title}. ${draft.line}.`, ...draft };
}
