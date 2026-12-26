/**
 * What our own pages show in numbers, as sentences that the Observatory agent can answer from. It
 * can't see charts or lists, so without these it only knows what each plugin does and its total.
 *
 * Written to page-data/answer-numbers.json by scripts/generate-page-data.ts, from the files behind the
 * pages, so an answer never differs from the page it links to. Small models copy better than they
 * calculate, so every line holds finished numbers, and each list is in order.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import type { AnswerNumbers, AnswerTopic } from './answers/api';
import type { AwardMonthPageData } from './awards';
import {
	growthSteps,
	shareChanges,
	type CategoryGrowth,
	type GrowthWeeks,
	type ShareChange
} from './category-growth';
import { formatAbout } from './downloads/axis';
import type { DepartedPluginsFile } from './departed-plugins';
import type {
	ExplorerCategory,
	ExplorerData,
	ExplorerPeriod,
	ExplorerRange
} from './downloads/explorer';
import type { MakersIndex } from './makers';
import type {
	CategoriesPageData,
	DirectoryPlugin,
	LeadersPageData,
	LongerPeriods,
	NewPageData,
	ThisWeekPageData,
	UpdatesPageData
} from './page-data';
import type { BoomPageData } from './plugin-boom';
import type { SubcategoryPageData } from './subcategory-page';
import { families, type ThemesData } from './themes';

/** One page's numbers. `about` is the category or subcategory it is about, if it is only about one. */
export interface NumbersSheet extends AnswerNumbers {
	topic: AnswerTopic;
	about?: string;
}

export interface NumbersFile {
	dataDate: string;
	sheets: NumbersSheet[];
}

export interface NumbersSources {
	categories: CategoriesPageData;
	growthWeeks: GrowthWeeks;
	categoryPeriods: LongerPeriods;
	/** Every category with its downloads and change by period, as on the homepage */
	explorerCategories: ExplorerCategory[];
	movers: LongerPeriods;
	leaders: LeadersPageData;
	subcategories: SubcategoryPageData[];
	/** By category id, and `all` */
	explorers: ExplorerData[];
	/** Every plugin in Obsidian's list, with the total that its page and its rank use */
	directory: DirectoryPlugin[];
	thisWeek: ThisWeekPageData;
	/** Plugins that left the list in the last seven days */
	leftThisWeek: number;
	newcomers: NewPageData;
	updates: UpdatesPageData;
	departed: DepartedPluginsFile;
	makers: MakersIndex;
	themes: ThemesData;
	boom: BoomPageData;
	/** The newest month, or nothing before the first */
	awards?: AwardMonthPageData;
	/** Plugins in Obsidian's list by day */
	pluginCounts: Array<{ date: string; count: number }>;
}

const YEAR_WEEKS = 52;
/** Weeks at both ends that shares are measured over, as in category-growth.ts */
const ENDS = 4;
const HALF = 26;
/** Below this in a typical week, a plugin doubles by chance */
const LEAST_WEEK = 25;
const MIN_GROWTH = 1.05;

const PERIODS: Record<ExplorerRange, string> = {
	month: 'the last 30 days',
	quarter: 'the last three months',
	year: 'the last twelve months',
	all: 'all time'
};
const COMPARED: ExplorerPeriod[] = ['month', 'quarter', 'year'];

const count = (value: number) => Math.round(value).toLocaleString('en-US');
const percent = (share: number) =>
	share > 0 && share < 0.001 ? 'under 0.1%' : `${(100 * share).toFixed(share < 0.095 ? 1 : 0)}%`;
const change = (value: number | null) =>
	value === null ? '' : `, ${value < 0 ? 'down' : 'up'} ${Math.abs(Math.round(100 * value))}%`;
const plugin = ({ id, name }: { id: string; name: string }) => `[${name}](${id})`;
const page = (name: string, path: string) => `[${name}](page:${path})`;
const sum = (values: Array<number | null>) => values.reduce<number>((all, v) => all + (v ?? 0), 0);

function median(values: Array<number | null>) {
	const known = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
	return known.length ? known[Math.floor(known.length / 2)] : 0;
}

/** Where many downloads meet few plugins */
const perPlugin = (groups: Array<{ name: string; downloads: number; plugins: number }>) =>
	groups
		.filter(({ plugins }) => plugins > 0)
		.sort((a, b) => b.downloads / b.plugins - a.downloads / a.plugins)
		.slice(0, 8)
		.map(
			({ name, downloads, plugins }, i) =>
				`${i + 1}. ${name} ${count(downloads / plugins)} (${count(plugins)} plugins)`
		)
		.join('; ');

const shares = ({ from, to }: ShareChange) =>
	`${percent(from)} of all downloads a year ago, ${percent(to)} now`;

/** Why fewer downloads in these months are not fewer people */
const NOT_PEOPLE =
	'Part of any fall since October 2026 is automated requests that mostly stopped in early November, as [our guide to falling downloads](guide:falling-downloads) explains, so it does not show that people left.';

/**
 * Which categories got fewer downloads. One can lose part of all downloads and still get more of
 * them, when others grow faster, so the list of parts alone can't say what shrank.
 */
function fallenLine(categories: ExplorerCategory[], range: ExplorerPeriod) {
	const compared = categories
		.flatMap(({ id, name, periods }) => {
			const { downloads, change: gain } = periods[range];
			return gain === null ? [] : [{ link: page(name, `/categories/${id}`), downloads, gain }];
		})
		.sort((a, b) => a.gain - b.gain);
	if (!compared.length) return [];
	const fallen = compared.filter(({ gain }) => gain < 0);
	if (!fallen.length) {
		return `No category had fewer downloads in ${PERIODS[range]} than in the same time before, among the ${compared.length} old enough to compare. The smallest gains: ${compared
			.slice(0, 3)
			.map(({ link, gain }) => `${link}${change(gain)}`)
			.join('; ')}.`;
	}
	return `Categories with fewer downloads in ${PERIODS[range]} than in the same time before, the biggest fall first: ${fallen
		.map(({ link, downloads, gain }, i) => `${i + 1}. ${link} ${count(downloads)}${change(gain)}`)
		.join('; ')}. ${NOT_PEOPLE}`;
}

/** The leaders, risers and new plugins of one category, or of all of them */
function explorerLines({ id: about, plugins, periods }: ExplorerData, directory: DirectoryPlugin[]): string[] {
	const named = (id: string) => plugin({ id, name: plugins[id].name });
	const lines = (Object.keys(PERIODS) as ExplorerRange[]).flatMap((range) => {
		const { downloads = [] } = periods[range] ?? {};
		if (!downloads.length) return [];
		// The chart's own totals also count versions that Obsidian no longer does, which only the note
		// beside the chart explains. An answer has to give the total that the plugin's page gives.
		const list =
			range === 'all'
				? directory
						.filter(({ category, alsoIn = [] }) => about === 'all' || [category, ...alsoIn].includes(about))
						.sort((a, b) => b.downloads - a.downloads)
						.slice(0, downloads.length)
						.map((one, i) => `${i + 1}. ${plugin(one)} ${count(one.downloads)}`)
				: downloads.map(({ id, value }, i) => `${i + 1}. ${named(id)} ${count(value)}`);
		return `Most downloaded in ${PERIODS[range]}, in order: ${list.join('; ')}.`;
	});
	for (const range of Object.keys(PERIODS) as ExplorerRange[]) {
		const isAll = range === 'all';
		const { growing, new: arrived } = periods[range] ?? {};
		if (growing?.lines.length) {
			const list = growing.lines.map(
				({ id, before, now }, i) =>
					`${i + 1}. ${named(id)} ${(now / before).toFixed(1)} times as many (from ${count(before)} to ${count(now)} a week)`
			);
			lines.push(
				`Fastest-growing in ${PERIODS[range]}, ${isAll ? "a typical week of the last three months against one of the plugin's first three months in our records" : 'against the same time before'}, among plugins that had at least ${growing.floor} downloads a week: ${list.join('; ')}.`
			);
		}
		if (arrived?.lines.length) {
			const list = arrived.lines.map(({ id, value }) => `${named(id)} ${count(value)}`);
			lines.push(
				isAll
					? `The biggest starts among the ${count(arrived.compared!)} plugins that arrived since our records began, by downloads in their first three months and leaving out plugins whose count jumped on a single day, are ${list.join('; ')}.`
					: `${count(arrived.count)} new plugins in ${PERIODS[range]}, the most downloaded of them being ${list.join('; ')}.`
			);
		}
	}
	return lines;
}

/** How a subcategory's part of all downloads changed in a year */
function subcategoryShare({ subcategory, bands }: SubcategoryPageData, all: Array<number | null>) {
	if (!bands || bands.all.length < YEAR_WEEKS || all.length < YEAR_WEEKS) return [];
	const share = (from: number, to?: number) =>
		sum(bands.all.slice(from, to)) / (sum(all.slice(from, to)) || 1);
	return [{ id: subcategory.id, from: share(-YEAR_WEEKS, ENDS - YEAR_WEEKS), to: share(-ENDS) }];
}

function subcategoryLines(data: SubcategoryPageData, share?: ShareChange): string[] {
	const { plugins, choices, news } = data;
	const names = new Map([...plugins, ...data.guests].map((one) => [one.id, one]));
	const text = (parts: SubcategoryPageData['opening']) =>
		parts.map((part) => (typeof part === 'string' ? part : plugin(part))).join('');
	const rising = plugins
		.map((one) => ({
			...one,
			before: median(one.weeks.slice(-HALF, -HALF / 2)),
			now: median(one.weeks.slice(-HALF / 2)),
			isNew: one.weeks.slice(-HALF)[0] === null
		}))
		.filter(
			({ before, now, week, isNew }) =>
				!isNew && before >= LEAST_WEEK && Math.min(now, week ?? 0) >= before * MIN_GROWTH
		)
		.sort((a, b) => b.now / b.before - a.now / a.before)
		.slice(0, 5);
	return [
		`${count(data.count)} plugins, with ${count(data.week)} downloads this week${change(data.change)} on the week before.`,
		...(share ? [`Its part of the downloads of all plugins: ${shares(share)}.`] : []),
		`Most downloaded this week, in order: ${plugins
			.slice(0, 10)
			.map((one) => `${plugin(one)} ${count(one.week ?? 0)}`)
			.join('; ')}.`,
		...(rising.length
			? [
					`Fastest-growing in ${PERIODS.quarter}, against the three months before: ${rising
						.map((one) => `${plugin(one)} ${(one.now / one.before).toFixed(1)} times as many`)
						.join('; ')}.`
				]
			: []),
		...choices.map(
			({ want, tip, plugins }) =>
				`To "${want}": ${plugins
					.flatMap((id) => names.get(id) ?? [])
					.map(plugin)
					.join(', ')}.${tip ? ` ${tip}` : ''}`
		),
		...news.map((item) => `News: ${text(item.text)}`)
	];
}

function categorySheets(sources: NumbersSources): NumbersSheet[] {
	const { categories, growthWeeks, categoryPeriods, subcategories, leaders, explorers, directory } = sources;
	const { growth } = categories as { growth: CategoryGrowth };
	const names = new Map(categories.categories.map(({ id, name }) => [id, name]));
	const link = (id: string) => page(names.get(id)!, `/categories/${id}`);
	const [half, year, long] = (['half', 'year', '3-years'] as const).map((range) =>
		shareChanges(growthSteps(growthWeeks, growth.end, range)).filter(({ id }) => names.has(id))
	);
	const yearOf = new Map(year.map((one) => [one.id, one]));
	// As on the category's own page, which also counts plugins that have it as a second category
	const leadersOf = new Map(
		explorers.map(({ id, plugins, periods }) => [
			id,
			(periods.year?.downloads ?? []).slice(0, 3).map((one) => ({ id: one.id, name: plugins[one.id].name }))
		])
	);
	const all = leaders.trends.all.weekly;
	const small = subcategories
		.flatMap((data) => subcategoryShare(data, all).map((share) => ({ ...share, data })))
		.sort((a, b) => b.to - b.from - (a.to - a.from));
	const smallShares = new Map(small.map((one) => [one.id, one]));
	const smallLine = ({ data, ...share }: (typeof small)[number]) =>
		`${page(data.subcategory.name, `/categories/${data.category.id}/${data.subcategory.id}`)} in ${data.category.name}: ${shares(share)}`;
	const ranked = [...small].sort((a, b) => b.to - a.to);

	return [
		{
			topic: 'categories',
			page: '/categories/chart/growth',
			name: 'How the categories grew',
			lines: [
				'All categories by how their part of all downloads changed in twelve months, from the biggest gain to the biggest loss. A category whose part got smaller can still have more downloads than before, because others grew faster.',
				...year.map((one, i) => {
					const led = leadersOf.get(one.id)?.map(plugin).join(', ');
					return `${i + 1}. ${link(one.id)}: ${shares(one)}${led ? `. Most downloaded in it in ${PERIODS.year}, in order: ${led}` : ''}.`;
				}),
				...[
					{ changes: half, period: 'six months' },
					{ changes: long, period: 'three years' }
				].map(
					({ changes, period }) =>
						`Biggest gains of their part of all downloads in ${period}: ${changes
							.slice(0, 3)
							.map(({ id, from, to }) => `${link(id)} from ${percent(from)} to ${percent(to)}`)
							.join('; ')}. Biggest losses of their part of all downloads: ${changes
							.slice(-3)
							.reverse()
							.map(({ id, from, to }) => `${link(id)} from ${percent(from)} to ${percent(to)}`)
							.join('; ')}.`
				),
				'Part of the growth from July to early November 2026 came from automated requests, which [our guide to falling downloads](guide:falling-downloads) explains.'
			]
		},
		{
			topic: 'categories',
			page: '/categories',
			name: 'All categories and kinds of plugins',
			lines: [
				'Categories by downloads this week, the most downloaded first. A plugin in two categories counts in both.',
				...categories.categories.map(
					(one, i) =>
						`${i + 1}. ${link(one.id)}: ${count(one.pluginCount)} plugins, ${count(one.value)} downloads this week${change(one.change)} on the week before, ${count(one.totalDownloads)} in total.`
				),
				...(['quarter', 'year'] as const).map(
					(range) =>
						`Downloads in ${PERIODS[range]}, against the same time before: ${categoryPeriods[
							range
						].tiles
							.map(
								({ id, value, change: gain }) => `${names.get(id)} ${count(value)}${change(gain)}`
							)
							.join('; ')}.`
				),
				...COMPARED.flatMap((range) => fallenLine(sources.explorerCategories, range)),
				`Categories by downloads this week for each plugin in them, so those with many downloads for few plugins come first: ${perPlugin(categories.categories.map((one) => ({ name: link(one.id), downloads: one.value, plugins: one.pluginCount })))}.`,
				`Within the categories there are ${subcategories.length} smaller kinds of plugins. Those whose part of all downloads gained the most in twelve months, in order: ${small.slice(0, 12).map(smallLine).join('; ')}.`,
				`Kinds whose part of all downloads lost the most in twelve months, in order: ${small.slice(-8).reverse().map(smallLine).join('; ')}.`,
				`The most downloaded kinds now, in order: ${ranked
					.slice(0, 12)
					.map(({ data, to }) => `${data.subcategory.name} ${percent(to)} of all downloads`)
					.join('; ')}.`
			]
		},
		...explorers
			.filter(({ id }) => names.has(id))
			.map((data): NumbersSheet => {
				const one = categories.categories.find(({ id }) => id === data.id)!;
				const share = yearOf.get(data.id);
				return {
					topic: 'categories',
					about: data.id,
					page: `/categories/${data.id}`,
					name: one.name,
					lines: [
						`${count(one.pluginCount)} plugins, with ${count(one.value)} downloads this week${change(one.change)} on the week before.`,
						...(share
							? [
									`Its part of the downloads of all plugins: ${shares(share)}. That is place ${year.indexOf(share) + 1} of ${year.length} by growth.`
								]
							: []),
						...explorerLines(data, directory)
					]
				};
			}),
		...subcategories.map(
			(data): NumbersSheet => ({
				topic: 'categories',
				about: data.subcategory.id,
				page: `/categories/${data.category.id}/${data.subcategory.id}`,
				name: data.subcategory.name,
				lines: subcategoryLines(data, smallShares.get(data.subcategory.id))
			})
		)
	];
}

function pluginSheets({ explorers, directory, movers, thisWeek }: NumbersSources): NumbersSheet[] {
	const all = explorers.find(({ id }) => id === 'all')!;
	const { climbing, leaders, places } = thisWeek.changes;
	const lost = COMPARED.flatMap((range) => {
		const tiles = movers[range].tiles.filter(({ change }) => (change ?? 0) < 0).slice(0, 8);
		if (!tiles.length) return [];
		const list = tiles.map(
			(one) => `${plugin(one)} ${count(one.value)} fewer${change(one.change)}`
		);
		return `Lost the most downloads in ${PERIODS[range]}, against the same time before: ${list.join('; ')}.`;
	});
	return [
		{
			topic: 'plugins',
			page: '/leaders',
			name: 'The most downloaded plugins',
			lines: [
				'These are about all plugins together.',
				`Most downloaded this week, in order: ${leaders
					.map((one) => `${plugin(one)} ${count(one.week)}${change(one.change)}`)
					.join('; ')}. ${plugin(places.plugins[0])} has been first for ${places.streak} weeks.`,
				...explorerLines(all, directory),
				...lost
			]
		},
		{
			topic: 'plugins',
			page: '/this-week',
			name: 'This week',
			lines: [
				`Widely downloaded plugins that grew the most this week, on the week before: ${climbing
					.map((one) => `${plugin(one)}${change(one.change)} to ${count(one.week)}`)
					.join('; ')}.`,
				...(thisWeek.changes.typical
					? [
							`A typical plugin's downloads this week, on the week before${change(thisWeek.changes.typical.change)}.`
						]
					: [])
			]
		}
	];
}

function listSheets({
	newcomers,
	updates,
	departed,
	leftThisWeek,
	pluginCounts,
	categories,
	explorers
}: NumbersSources): NumbersSheet[] {
	const gone = Object.entries(departed.plugins).map(([id, one]) => ({ id, ...one }));
	const goneLine = (one: (typeof gone)[number]) =>
		`${plugin(one)} (last listed ${one.lastListed}, ${count(one.totalDownloads ?? 0)} downloads${one.reason ? `, Obsidian's reason: ${one.reason}` : ''})`;
	const byDownloads = [...gone].sort((a, b) => (b.totalDownloads ?? 0) - (a.totalDownloads ?? 0));
	const recentFrom = pluginCounts.at(-90)?.date ?? '';
	const recent = byDownloads.filter(({ lastListed }) => lastListed >= recentFrom);
	const yearEnds = pluginCounts.filter(
		({ date }, i) => date.slice(0, 4) !== pluginCounts[i + 1]?.date.slice(0, 4)
	);
	const { periods } = explorers.find(({ id }) => id === 'all')!;
	return [
		{
			topic: 'new',
			page: '/new',
			name: "This week's new plugins",
			lines: [
				`${count(newcomers.plugins.length)} new plugins this week. The most downloaded of them: ${newcomers.plugins
					.slice(0, 12)
					.map((one) => `${plugin(one)} (${one.description.slice(0, 90)}) ${count(one.downloads)}`)
					.join('; ')}.`,
				`This week's new plugins by category: ${newcomers.categories.map(({ name, value }) => `${name} ${value}`).join(', ')}.`,
				...COMPARED.flatMap((range) => {
					const arrived = periods[range]?.new;
					return arrived ? `${count(arrived.count)} new plugins in ${PERIODS[range]}.` : [];
				})
			]
		},
		{
			topic: 'updates',
			page: '/updates',
			name: "This week's new versions",
			lines: [
				`${count(updates.count)} plugins got a new version this week. The most downloaded of them, the newest first: ${updates.plugins
					.slice(0, 25)
					.map((one) => `${plugin(one)} ${one.version} on ${one.date}`)
					.join('; ')}.`
			]
		},
		{
			topic: 'departed',
			page: '/departed',
			name: 'Departed plugins',
			lines: [
				`${count(gone.length)} plugins that Obsidian once listed are not in its list now, and ${count(leftThisWeek)} left this week. Some come back within days. When no reason is given here, Obsidian published none.`,
				`The most downloaded that left in the last three months: ${recent.slice(0, 12).map(goneLine).join('; ')}.`,
				`The most downloaded of all time: ${byDownloads.slice(0, 12).map(goneLine).join('; ')}.`
			]
		},
		{
			topic: 'obsidian',
			page: '/plugins',
			name: 'All plugins',
			lines: [
				`Obsidian lists ${count(categories.totalPlugins)} plugins with ${count(categories.totalDownloads)} downloads in total.`,
				...COMPARED.flatMap((range) => {
					const { value, previous } = periods[range]?.total ?? {};
					return value
						? `All plugins together had about ${formatAbout(value)} downloads in ${PERIODS[range]}${previous ? `${change(value / previous - 1)} from ${formatAbout(previous)} in the same time before` : ''}, also counting plugins that have left the list. ${page('Chart of all downloads', '/chart/explorer?view=total')}.`
						: [];
				}),
				NOT_PEOPLE,
				`Plugins in the list at the end of each year: ${yearEnds.map(({ date, count: total }) => `${count(total)} on ${date}`).join('; ')}.`,
				...COMPARED.flatMap((range) => {
					const arrived = periods[range]?.new;
					return arrived ? `${count(arrived.count)} new plugins in ${PERIODS[range]}.` : [];
				})
			]
		}
	];
}

function otherSheets({ makers, themes, boom, awards }: NumbersSources): NumbersSheet[] {
	const maker = (one: MakersIndex['makers'][number]) =>
		`${page(one.name, `/makers/${one.login.toLowerCase()}`)} ${count(one.week)} this week, ${count(one.total)} in total, ${one.plugins} plugins, mostly ${plugin(one.top)}`;
	const theme = ({ name, author, downloads }: ThemesData['themes'][number]) =>
		`${name} by ${author}${downloads === null ? '' : ` ${count(downloads)}`}`;
	const themesWith = (test: (theme: ThemesData['themes'][number]) => boolean, length: number) =>
		themes.themes.filter(test).slice(0, length).map(theme).join('; ');
	const listed = boom.months.map((month, i) => `${month} ${count(boom.listed[i])}`);
	return [
		{
			topic: 'makers',
			page: '/makers',
			name: 'Plugin makers',
			lines: [
				`Makers whose plugins were downloaded the most this week, in order: ${makers.makers.slice(0, 15).map(maker).join('; ')}.`,
				`Makers with the most plugins, in order: ${[...makers.makers]
					.sort((a, b) => b.plugins - a.plugins)
					.slice(0, 10)
					.map((one) => `${page(one.name, `/makers/${one.login.toLowerCase()}`)} ${one.plugins}`)
					.join('; ')}.`,
				`Makers whose plugins were downloaded the most in total, in order: ${[...makers.makers]
					.sort((a, b) => b.total - a.total)
					.slice(0, 10)
					.map(
						(one) => `${page(one.name, `/makers/${one.login.toLowerCase()}`)} ${count(one.total)}`
					)
					.join('; ')}.`
			]
		},
		{
			topic: 'themes',
			page: '/themes',
			name: 'Obsidian themes',
			lines: [
				`Themes change how Obsidian looks. They are not plugins. Obsidian lists ${count(themes.total)} of them.`,
				`Most downloaded, in order: ${themesWith(() => true, 15)}.`,
				`Most downloaded that are only dark: ${themesWith(({ modes }) => modes.join() === 'dark', 6)}.`,
				`Most downloaded that are only light: ${themesWith(({ modes }) => modes.join() === 'light', 6)}.`,
				...families.map(
					({ id, name }) =>
						`${page(`${name} themes`, `/themes/${id}`)}: ${count(themes.families[id] ?? 0)}. Most downloaded: ${themesWith(({ family }) => family === id, 4)}.`
				)
			]
		},
		{
			topic: 'obsidian',
			page: '/boom',
			name: 'The boom in Obsidian plugins',
			lines: [
				`New plugins in Obsidian's list by month: ${listed.join(', ')}. In May 2026 Obsidian began to review new plugins automatically, and many that had waited came in at once.`,
				`New projects on GitHub by month, ${boom.months[0]} to ${boom.months.at(-1)}: ${boom.projects
					.map(
						({ name, values }) =>
							`${name} plugins or extensions ${values.map((value) => value ?? 'unknown').join(', ')}`
					)
					.join('; ')}.`,
				...(boom.creditedNow === null || boom.creditedBefore === null
					? []
					: [
							`Of the changes made to the code of Obsidian plugins in the last three months, ${percent(boom.creditedNow)} name an AI tool as co-author, up from ${percent(boom.creditedBefore)} a year earlier. Many people use AI tools without leaving a credit.`
						])
			]
		},
		...(awards
			? [
					{
						topic: 'awards' as const,
						page: `/awards/${awards.month}`,
						name: `Most downloaded plugins of ${awards.month}`,
						lines: [
							`The most downloaded plugin of the month ${awards.month} for each job: ${awards.awards
								.map(({ job, winner }) => `${job}: ${plugin(winner)} ${count(winner.downloads)}`)
								.join('; ')}.`
						]
					}
				]
			: [])
	];
}

export function buildAnswerNumbers(sources: NumbersSources): NumbersFile {
	return {
		dataDate: sources.categories.dataDate,
		sheets: [
			...categorySheets(sources),
			...pluginSheets(sources),
			...listSheets(sources),
			...otherSheets(sources)
		]
	};
}
