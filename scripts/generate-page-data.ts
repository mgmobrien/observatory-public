// Generates the small files that pages load. See src/lib/page-data.ts for the layout.
//
// Runs as part of `npm run build`, from the committed files in static/observatory and from
// the plugin files that generate-agent-files.ts writes just before. The output is gitignored
// because all of it changes every day.
import fs from 'fs';
import { join } from 'path';
import type { PluginFile } from '../src/lib/agent-files';
import type { ReleaseNotesFile } from '../src/lib/changes';
import type { CategoryPlugin } from '../src/lib/components/observatory/CategoryPluginsTable/types';
import { prepareCategoryStats } from '../src/lib/components/observatory/CategoryStats/utils/prepareCategoryStats';
import type {
	ArrivalDot,
	DepartedPluginsFile,
	PluginRecord,
	UncategorizedPluginsFile
} from '../src/lib/departed-plugins';
import type { MaintenanceRecord } from '../src/lib/components/observatory/PluginMaintenance/utils/maintenanceSignal';
import type {
	CategoriesPageData,
	CategoryPageData,
	DepartedSearchEntry,
	DirectoryPageData,
	DirectoryPlugin,
	HomePageData,
	WeekPlugin,
	CategoryLines,
	LongerPeriods,
	PeriodTiles,
	NewPageData,
	NewPlugin,
	UpdatedPlugin,
	UpdateWave,
	UpdatesPageData,
	ThisWeekPageData,
	WeekMover,
	PluginMetadata,
	PluginPageData,
	LeaderPlaces
} from '../src/lib/page-data';
import { directoryPage, namedCategories, OPENING_VIEW } from '../src/lib/directory-page';
import { chartOnly, readTwoByTwos, type TwoByTwo } from '../src/lib/two-by-two';
import {
	buildMakerNames,
	buildMakers,
	type MakerProfile,
	type MakersFile,
	type MakersIndex,
	type PluginSource
} from '../src/lib/makers';
import { buildUnlisted, countCategories, type UnlistedPageData } from '../src/lib/unlisted';
import { prepareBoom } from '../src/lib/plugin-boom';
import { IN_CHART, prepareThemePages, prepareThemes } from '../src/lib/themes';
import { packLine } from '../src/lib/downloads/packed-line';
import { AUTOMATIC_REVIEW_DATE } from '../src/lib/departed-plugins';
import { MAX_LINES } from '../src/lib/downloads/colors';
import { packHeights, skyHeight, type SkyData, type SkyMore, type SkyPlugins } from '../src/lib/downloads/sky';
import { changeOf, typicalChange } from '../src/lib/downloads/change';
import {
	knownDays,
	buildSeries,
	PERIODS,
	fullWeeks,
	lineValues,
	sumRange,
	toDate,
	toDay,
	uncountedDays,
	type DownloadSeries,
	type Period
} from '../src/lib/downloads/series';
import {
	ALL,
	EXPLORER_RANGES,
	HOME_RANGE,
	buildExplorer,
	openingOf,
	type ExplorerCategory
} from '../src/lib/downloads/explorer';
import { addSums, allDownloads, sumsOf, type DownloadSums } from '../src/lib/downloads/all-downloads';
import { buildReplay, openReplay } from '../src/lib/downloads/replay';
import { buildTrends, type TrendPlugin } from '../src/lib/downloads/trends';
import {
	firstDay,
	packFollowing,
	readReleases,
	RELEASE_DAYS,
	type FollowedPlugin,
	type FollowingData
} from '../src/lib/following';
import {
	categoryLeaders,
	compared,
	MONTH_DAYS,
	placesOverTime,
	weeklyPlaces,
	sameMaker,
	NEXT_WEEKS,
	type Candidate,
	type NextPlugins,
	type PluginPairs
} from '../src/lib/next-plugins';
import { buildPluginNames } from '../src/lib/plugin-names';
import { prepareWriteUp } from '../src/lib/plugin-profile';
import { describe, describeAll, readProfile } from '../src/lib/server/plugin-profiles';
import { linesByPlugin, readLines } from '../src/lib/visitor-lines';
import { cardOf, linesOf, prepareLoadouts, readLoadouts, turnedOnBy } from '../src/lib/visitor-loadouts';
import { prepareInUse, type VaultUse } from '../src/lib/in-use';
import { prepareVaults, type KnownPlugin } from '../src/lib/shared-vaults';
import { readEntries, readFound } from './shared-vaults/read';
import {
	buildCard,
	buildSubcategory,
	type Job,
	type Member,
	type NamedSubcategory,
	type SubcategoryText
} from '../src/lib/subcategory-page';
import { countTies, MOVE_DAYS, movedSince, placesAround, type Place } from '../src/lib/places';
import { compareAtSameAge } from '../src/lib/same-age';
import { blockedPlugins } from '../src/lib/blocked-plugins';
import { littleKnown } from '../src/lib/little-known';
import type { AwardMonth, AwardMonthPageData, AwardPageData, PluginAward } from '../src/lib/awards';
import { buildAnswerNumbers } from '../src/lib/answer-numbers';
import { buildCategoryGrowth, type GrowthPlugin, type GrowthWeeks } from '../src/lib/category-growth';
import { countSubcategories, type Subcategory } from '../src/lib/subcategories';
import { layOutSides, layOutTiles } from '../src/lib/server/treemap';
import {
	decodeDownloads,
	newReleases,
	type DownloadPoint,
	type PluginHistory,
	type PluginHistoryFile
} from '../src/lib/utils/plugin-history';
import type { ChangesInput, Releases } from './build-data/changes-pages';
import type { NextPluginsInput } from './build-data/next-plugins';
import { inWorker, split, THREADS } from './build-data/workers';

const DATA_DIR = 'static/observatory';
const OUTPUT_DIR = join(DATA_DIR, 'page-data');
const RELEASE_NOTES_DIR = 'src/lib/data/observatory-raw/github-release-notes';
const VISITOR_LINES_FILE = 'src/lib/data/visitor-lines.json';
const VISITOR_LOADOUTS_FILE = 'src/lib/data/observatory-derived/visitor-loadouts.json';
const RELAY = 'system3-relay';
const MAKERS_RAW_FILE = 'src/lib/data/observatory-raw/github-makers/makers.json';
const BOOM_FILE = 'src/lib/data/plugin-boom.json';
const THEMES_DIR = 'src/lib/data/observatory-raw/obsidian-themes-metadata';
const THEME_COUNTS_DIR = 'src/lib/data/observatory-raw/obsidian-themes-downloads';
const THEME_COLORS_FILE = 'src/lib/data/theme-colors.json';
const DEPARTED_THEMES_FILE = 'src/lib/data/observatory-derived/departed-themes.json';
const THEME_PHOTOGRAPHS_FILE = 'src/lib/data/theme-photographs.json';
const PLACEMENTS_DIR = 'src/lib/data/observatory-derived/categories';
const AWARDS_DIR = 'src/lib/data/observatory-derived/awards';
const SUBCATEGORY_TEXTS_DIR = 'src/lib/data/subcategory-texts';
const USE_FILE = 'src/lib/data/vault-use.json';
const PAIRS_FILE = 'src/lib/data/plugin-pairs.json';
const SUBCATEGORIES_FILE = 'src/lib/data/observatory-derived/categories/subcategories.json';
const UNLISTED_PLACEMENTS_FILE = `${PLACEMENTS_DIR}/unlisted.json`;

/** Rows in a category page's table when it opens */
const TOP_PLUGIN_COUNT = 10;
/** Plugins named as a category's most downloaded this week, on plugin pages and the home page */
const CATEGORY_LEADER_COUNT = 3;
/** Weeks in the small lines beside categories and plugins */
const LINE_WEEKS = 26;
/** Days around the new versions on the page of updates, and plugins in its opening chart */
const WAVE_DAYS = 28;
const WAVE_COUNT = 6;
/** Downloads a day before the release. Below this, a jump can be a handful of people. */
const WAVE_MIN_DOWNLOADS = 50;
/** Plugins in each list under the home page's explorer */
const HOME_LIST_COUNT = 6;
/** Named on the home page as the most downloaded of all time */
const ALL_TIME_COUNT = 5;
/** Plugins in each table on /this-week */
const WEEK_PLUGIN_COUNT = 10;

/** Plugins in each list of what changed, on /this-week */
const CHANGE_COUNT = 5;
/** Plugins on each side of the chart of movers */
const MOVER_COUNT = 14;
/** The chart of new plugins: days it covers, and dots for this week's plugins and earlier ones */
const ARRIVAL_DAYS = 28;
const NEWEST_DOTS = 50;
const EARLIER_DOTS = 110;
/** Plugins and weeks in the chart of weekly leaders */
const LEADER_COUNT = 8;
const LEADER_WEEKS = 13;
/** Small plugins jump by large percentages every week, so only compare widely downloaded ones */
const CLIMBING_MIN_DOWNLOADS = 5000;
/** Plugins in the example at the top of /following */
const EXAMPLE_COUNT = 5;
/** Tiles in the chart of makers */
const MAKER_TILES = 24;
/** Plugins listed on the page of new versions */
const UPDATES_COUNT = 250;

interface CategoryMetrics {
	id: string;
	name: string;
	description: string;
	pluginCount: number;
	totalDownloads: number;
	dailyDownloads: number;
	plugins: Array<{
		id: string;
		name: string;
		downloads: number;
		dailyDownloads: number;
	}>;
}

function readJson<T>(path: string): T {
	return JSON.parse(fs.readFileSync(join(DATA_DIR, path), 'utf-8'));
}

function write(path: string, data: unknown) {
	fs.writeFileSync(join(OUTPUT_DIR, `${path}.json`), JSON.stringify(data));
}

// Uses the plugin files, so /this-week and the files for agents always give the same numbers
function prepareWeek(
	categories: CategoryMetrics[],
	files: PluginFile[],
	/** The most downloaded in each category this week, as on the category and plugin pages */
	weekLeaders: Map<string, Array<{ id: string; name: string }>>
): Omit<ThisWeekPageData, 'trends' | 'changes'> {
	const { dataDate } = files[0];
	const weekStart = new Date(Date.parse(dataDate) - 7 * 24 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 10);

	const plugins: WeekPlugin[] = files.map(({ id, name, category, downloads }) => ({
		id,
		name,
		category,
		downloads: downloads.total,
		// An earlier start means the plugin was missing that day, so the count covers more than a week
		last7Days: downloads.last7Days?.since === weekStart ? downloads.last7Days.count : null
	}));

	return {
		dataDate,
		mostDownloaded: [...plugins]
			.sort((a, b) => b.downloads - a.downloads)
			.slice(0, WEEK_PLUGIN_COUNT),
		mostDownloadedThisWeek: plugins
			.filter((plugin) => plugin.last7Days !== null)
			.sort((a, b) => b.last7Days! - a.last7Days!)
			.slice(0, WEEK_PLUGIN_COUNT),
		categories: categories
			.map(({ id, name, pluginCount }) => ({
				id,
				name,
				pluginCount,
				leaders: (weekLeaders.get(id) ?? []).map(({ id, name }) => ({ id, name }))
			}))
			.sort((a, b) => b.pluginCount - a.pluginCount)
	};
}

/** What the lists of plugins say about a plugin's last seven days */
function weekAndChange(series: DownloadSeries) {
	const { value, compared } = sumRange(series, 'week');
	const change = changeOf(compared);
	return {
		week: value,
		change: change === null ? null : +change.toFixed(4),
		uncounted: uncountedDays(series) || undefined
	};
}

/**
 * Share of the downloads that a change over a longer period has to cover. The rest is from plugins too
 * new to compare. The week asks for more, because few plugins are that new.
 */
const MIN_COMPARED = 0.5;

/** Downloads of several plugins together, and the change on the period before */
function addUpPeriod(series: DownloadSeries[], period: Period) {
	let value = 0;
	const both = { downloads: 0, now: 0, before: 0 };
	for (const one of series) {
		const sum = sumRange(one, period);
		value += sum.value ?? 0;
		if (!sum.compared) continue;
		both.downloads += sum.value ?? 0;
		both.now += sum.compared.value;
		both.before += sum.compared.previous;
	}
	const known = both.before && both.downloads >= MIN_COMPARED * value;
	return { value, change: known ? +(both.now / both.before - 1).toFixed(4) : null };
}

const longerPeriods = (tilesOf: (period: Period) => PeriodTiles): LongerPeriods =>
	Object.fromEntries(
		PERIODS.filter((period) => period !== 'week').map((period) => [period, tilesOf(period)])
	) as LongerPeriods;

/** Plugins on the card beside a category's totals */
const CARD_LEADERS = 5;
/** Plugins of one maker that can go on the chart that compares them */
const MAKER_COMPARED = 12;

/** One file per month, one per award, and what each plugin won, newest first */
function writeAwards(
	isLeftOut: (id: string) => boolean,
	/** By the id of a category or subcategory, for those that have a page now */
	fieldPages: Map<string, string>
): Map<string, PluginAward[]> {
	const months = fs
		.readdirSync(AWARDS_DIR)
		.sort()
		.reverse()
		.map((file): AwardMonth => JSON.parse(fs.readFileSync(join(AWARDS_DIR, file), 'utf-8')))
		.map((saved) => ({
			...saved,
			// A plugin found to be a copy after it won. Its award's address leads to the month's page.
			awards: saved.awards.filter(({ places }) => !isLeftOut(places[0].id))
		}));
	const won = new Map<string, PluginAward[]>();
	const winners = new Map<string, AwardPageData['months']>();
	for (const { month, awards } of months) {
		for (const { id, job, plugins, places } of awards) {
			won.set(places[0].id, [...(won.get(places[0].id) ?? []), { month, id, job, plugins }]);
			winners.set(id, [...(winners.get(id) ?? []), { month, winner: places[0].name }]);
		}
	}
	// The one among the most plugins says most, so it leads
	for (const list of won.values()) list.sort((a, b) => b.month.localeCompare(a.month) || b.plugins - a.plugins);
	for (const { awards, ...saved } of months) {
		fs.mkdirSync(join(OUTPUT_DIR, 'awards', saved.month), { recursive: true });
		write(`awards/${saved.month}`, {
			...saved,
			awards: awards.map(({ places, downloads: _, ...award }) => ({
				...award,
				winner: places[0]
			})),
			months: months.map(({ month }) => month)
		} satisfies AwardMonthPageData);
		for (const award of awards) {
			write(`awards/${saved.month}/${award.id}`, {
				...saved,
				award: { ...award, places: award.places.filter(({ id }) => !isLeftOut(id)) },
				fieldPage: fieldPages.get(award.id) ?? null,
				months: winners.get(award.id)!
			} satisfies AwardPageData);
		}
	}
	write('awards', months.map(({ month }) => month));
	return won;
}

/** One file per subcategory that has plugins, and the cards that lead to all of them */
function writeSubcategories(
	listed: Subcategory[],
	categoryNames: Map<string, string>,
	/** Empty for a plugin without current counts */
	memberOf: (id: string) => Member[],
	/** Of any plugin that has a page, also one that left Obsidian */
	pluginNameOf: (id: string) => string | undefined,
	/** Main one first. Undefined for a plugin that the nightly update has not placed yet. */
	placesOf: (id: string) => string[] | undefined,
	pluginIds: string[],
	dataDate: string,
	twoByTwos: Map<string, TwoByTwo>
) {
	const read = <T>(dir: string, file: string): T =>
		JSON.parse(fs.readFileSync(join(dir, file), 'utf-8'));
	const placements = read<Record<string, string[]>>(PLACEMENTS_DIR, 'placements.json');
	const jobs = read<Record<string, Job>>('src/lib/data', 'jobs.json');
	const members = new Map(listed.map(({ id }) => [id, [] as Member[]]));
	const nameOf = new Map(listed.map(({ id, name }) => [id, name]));
	for (const id of pluginIds) {
		const member = memberOf(id);
		// A removed subcategory can stay in a plugin's data until the next nightly update
		const places = (placesOf(id) ?? placements[id] ?? []).filter((place) => members.has(place));
		// Every plugin counts in full wherever it is placed. Counting only the main place once left
		// Relay out of the shared folders, where everyone would look for it.
		for (const [i, place] of places.entries()) {
			const mainly = i ? nameOf.get(places[0]) : undefined;
			members.get(place)!.push(...member.map((plugin) => ({ ...plugin, mainly })));
		}
	}
	const filled = listed.flatMap(({ id, category, name, description }) => {
		const placed = members.get(id)!;
		const categoryName = categoryNames.get(category);
		if (!categoryName) throw new Error(`Subcategory ${id} is in an unknown category: ${category}`);
		const subcategory: NamedSubcategory = {
			id,
			name,
			description,
			category: { id: category, name: categoryName }
		};
		return placed.length ? [{ subcategory, placed, card: buildCard(subcategory, placed) }] : [];
	});
	for (const { subcategory, placed } of filled) {
		const file = `${subcategory.id}.json`;
		const text = fs.existsSync(join(SUBCATEGORY_TEXTS_DIR, file))
			? read<SubcategoryText>(SUBCATEGORY_TEXTS_DIR, file)
			: undefined;
		const siblings = filled
			.filter((other) => other.subcategory.category.id === subcategory.category.id)
			.filter((other) => other.subcategory.id !== subcategory.id)
			.map(({ card }) => card)
			.sort((a, b) => b.week - a.week);
		write(
			`subcategories/${subcategory.id}`,
			{
				...buildSubcategory(
					subcategory,
					placed,
					text,
					siblings,
					dataDate,
					jobs,
					memberOf,
					pluginNameOf
				),
				twoByTwo: twoByTwos.get(subcategory.id)
			}
		);
	}
	write(
		'subcategories',
		filled.map(({ subcategory, card }) => ({
			category: subcategory.category.id,
			...card
		}))
	);
}

/** Writes the pages of changes, a share of the plugins in each thread */
async function writeChanges(
	plugins: Array<{ id: string; name: string; author: string; history?: PluginHistory | null }>,
	makerOf: Map<string, string>,
	dataDate: string
): Promise<Releases> {
	// A plugin in two lists is written once, as in the last of them
	const once = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	const withHistory = [...once.values()].flatMap(({ id, name, author, history }) =>
		history ? [{ id, name, author, maker: makerOf.get(id), versions: history.versions }] : []
	);
	const written = await Promise.all(
		split(withHistory).map((plugins) =>
			inWorker<ChangesInput, Releases>('./changes-pages.ts', {
				outputDir: OUTPUT_DIR,
				dataDate,
				plugins
			})
		)
	);
	return new Map(written.flatMap((releases) => [...releases]));
}

/** What every plugin's page leads on to, a share of the plugins in each thread */
async function findNextPlugins(
	subjects: Candidate[],
	listed: Candidate[],
	pairs: PluginPairs,
	dataDate: string,
	places: Map<string, Array<number | null>>
): Promise<Map<string, NextPlugins>> {
	const share = Math.ceil(subjects.length / THREADS);
	const found = await Promise.all(
		Array.from({ length: THREADS }, (_, i) =>
			inWorker<NextPluginsInput, Map<string, NextPlugins>>('./next-plugins.ts', {
				subjects,
				listed,
				pairs,
				dataDate,
				places,
				from: i * share,
				to: (i + 1) * share
			})
		)
	);
	return new Map(found.flatMap((some) => [...some]));
}

/** What the picture on /plugins needs to arrange its plugins in other ways than by arrival */
function skyMore(
	plugins: Omit<DirectoryPlugin, 'categoryName'>[],
	dataDate: string,
	repoOf: (id: string) => string | undefined,
	starsOf: (id: string) => number | undefined
): SkyMore {
	const { categories } = JSON.parse(
		fs.readFileSync(join(PLACEMENTS_DIR, 'categories.json'), 'utf-8')
	) as { categories: Array<{ id: string; name: string }> };
	const places = new Map(categories.map(({ id }, i) => [id, i]));
	const end = Date.parse(dataDate) + 86_400_000;

	// The maintenance data doesn't reach every plugin yet, but the makers' data also has stars
	const accounts: Record<string, { repos?: Array<{ name: string; stars: number }> }> = JSON.parse(
		fs.readFileSync(MAKERS_RAW_FILE, 'utf-8')
	);
	const stars = new Map<string, number>();
	for (const [login, { repos }] of Object.entries(accounts))
		for (const repo of repos ?? []) stars.set(`${login}/${repo.name}`.toLowerCase(), repo.stars);

	const repos = plugins.map(({ id }) => repoOf(id)?.toLowerCase() ?? '');
	const owners = repos.map((repo) => repo.split('/')[0]);
	const owned = new Map<string, number>();
	for (const owner of owners) owned.set(owner, (owned.get(owner) ?? 0) + 1);
	const several = [...owned].flatMap(([owner, count]) => (owner && count > 1 ? [owner] : []));
	const makers = new Map(several.map((owner, i) => [owner, i + 1]));

	return {
		dataDate,
		categories: categories.map(({ id, name }) => ({ id, name })),
		category: plugins.map(({ id, category }) => {
			const place = places.get(category);
			if (place === undefined) throw new Error(`${id} is in the unknown category ${category}`);
			return place;
		}),
		updated: plugins.map(({ lastUpdated, birthdate }) =>
			Math.max(0, Math.round((end - (lastUpdated ?? Date.parse(birthdate!))) / 3_600_000))
		),
		stars: plugins.map(({ id }, i) => starsOf(id) ?? stars.get(repos[i]) ?? null),
		versions: plugins.map(({ id }) => {
			const path = join(RELEASE_NOTES_DIR, `${id}.json`);
			if (!fs.existsSync(path)) return null;
			const { releases }: Partial<ReleaseNotesFile> = JSON.parse(fs.readFileSync(path, 'utf-8'));
			return releases?.length || null;
		}),
		maker: owners.map((owner) => makers.get(owner) ?? 0)
	};
}

/** Each plugin once, in its main category, with the ones that have left Obsidian's list */
function oncePerPlugin(
	classifications: Record<string, PluginMetadata>,
	histories: Map<string, PluginHistoryFile>,
	departed: DepartedPluginsFile,
	dates: string[]
): GrowthPlugin[] {
	// Plugins that left before they were sorted, or before the category they belong in was added
	const sorted: Record<string, string> = JSON.parse(
		fs.readFileSync(join(PLACEMENTS_DIR, 'departed.json'), 'utf-8')
	);
	const listed = [...histories].flatMap(([category, { plugins }]) =>
		Object.entries(plugins).map(([id, history]) => ({
			id,
			name: classifications[id]?.name ?? id,
			category,
			points: decodeDownloads(dates, history),
			listed: true
		}))
	);
	const known = new Set(listed.map(({ id }) => id));
	const gone = Object.entries(departed.plugins).flatMap(([id, plugin]) => {
		const category = sorted[id] ?? plugin.category;
		if (known.has(id) || !category) return [];
		return [
			{ id, name: plugin.name, category, points: decodeDownloads(dates, plugin.history), listed: false }
		];
	});
	return [...listed, ...gone];
}

async function main() {
	const metrics = readJson<{
		categories: CategoryMetrics[];
		lastUpdated: string;
	}>('category-metrics.json');
	const classifications = readJson<Record<string, PluginMetadata>>('plugin-classifications.json');
	const maintenance = readJson<Record<string, MaintenanceRecord>>('plugin-maintenance.json');
	const directory = readJson<{
		plugins: Omit<DirectoryPlugin, 'categoryName'>[];
	}>('plugin-directory.json');

	const departed = readJson<DepartedPluginsFile>('departed-plugins.json');
	const uncategorized = readJson<UncategorizedPluginsFile>('uncategorized-plugins.json');
	// Every page takes its descriptions from these four
	for (const records of [classifications, departed.plugins, uncategorized.plugins]) {
		describeAll(records);
	}
	for (const plugin of directory.plugins) {
		plugin.description = describe(plugin.id, plugin.description);
	}

	const histories = new Map<string, PluginHistoryFile>(
		fs
			.readdirSync(join(DATA_DIR, 'plugin-history'))
			.map((file) => [file.slice(0, -'.json'.length), readJson(`plugin-history/${file}`)])
	);
	const { dates } = histories.values().next().value!;
	for (const [id, history] of histories) {
		// One dates.json serves every plugin, so the files must agree
		if (history.dates.length !== dates.length || history.dates.at(-1) !== dates.at(-1)) {
			throw new Error(`plugin-history/${id}.json covers different days from the others`);
		}
	}

	for (const records of [departed, uncategorized]) {
		if (records.dates.length !== dates.length || records.dates.at(-1) !== dates.at(-1)) {
			throw new Error('departed or uncategorized plugins cover different days from plugin-history');
		}
	}

	const files = fs
		.readdirSync(join(DATA_DIR, 'plugins'))
		.map((file) => readJson<PluginFile>(`plugins/${file}`))
		.filter(({ notice }) => !notice);

	fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
	for (const dir of [
		'plugins',
		'changes',
		'categories',
		'category-plugins',
		'makers',
		'themes',
		'periods',
		'explorer',
		'replay',
		'subcategories',
		'vaults',
		'loadouts'
	]) {
		fs.mkdirSync(join(OUTPUT_DIR, dir), { recursive: true });
	}
	write('dates', dates);

	// The site counts the plugins that Obsidian has current numbers for, which are those in the
	// directory. The few others keep their pages.
	const counted = new Set(directory.plugins.map(({ id }) => id));
	const categories = metrics.categories.map((category) => {
		const plugins = category.plugins.filter(({ id }) => counted.has(id));
		return {
			...category,
			plugins,
			pluginCount: plugins.length,
			totalDownloads: plugins.reduce((sum, { downloads }) => sum + downloads, 0)
		};
	});
	const allCategories = categories.map(({ id, name }) => ({
		id,
		name
	}));
	const categoryNames = new Map(allCategories.map(({ id, name }) => [id, name]));
	const subcategories: Subcategory[] = JSON.parse(fs.readFileSync(SUBCATEGORIES_FILE, 'utf-8'));
	const subcategoryById = new Map(subcategories.map((one) => [one.id, one]));
	const categoryWeeks = new Map<string, PluginPageData['categoryWeek']>();
	const weekLeaders = new Map<string, Array<{ id: string; name: string }>>();
	const dailyDownloads = new Map<string, number>();

	// Metrics and histories list each plugin once, under its main category
	const alsoListed = new Map<string, CategoryMetrics['plugins']>();
	for (const plugin of categories.flatMap((category) => category.plugins)) {
		for (const id of classifications[plugin.id]?.alsoIn ?? []) {
			alsoListed.set(id, [...(alsoListed.get(id) ?? []), plugin]);
		}
	}
	// A plugin counts in full in every category that lists it, so categories add up to more than the
	// site. Totals of the whole site come from `categories`, where each plugin is once.
	// A category that was just added has a page before it has plugins, but nothing to compare yet.
	const filled = categories
		.map((category) => {
			const plugins = [...category.plugins, ...(alsoListed.get(category.id) ?? [])];
			return {
				...category,
				plugins,
				pluginCount: plugins.length,
				totalDownloads: plugins.reduce((sum, { downloads }) => sum + downloads, 0)
			};
		})
		.filter(({ plugins }) => plugins.length);
	const historyOf = (id: string) => histories.get(classifications[id].category)?.plugins[id];

	const ids = Object.keys(classifications).filter((id) => classifications[id].category);

	const trendPlugins = new Map<string, TrendPlugin>();
	for (const { id, name } of categories.flatMap((category) => category.plugins)) {
		const series = buildSeries(decodeDownloads(dates, historyOf(id)), dates.at(-1)!);
		if (series) trendPlugins.set(id, { id, name, series });
	}
	const typical = typicalChange(
		[...trendPlugins.values()].map(({ series }) => series.compared.week)
	);
	const typicalOf = (period: Period) =>
		typicalChange([...trendPlugins.values()].map(({ series }) => series.compared[period]));
	const weekOf = (id: string) => {
		// A plugin that waits for its category is in no chart, but its downloads are counted
		const waiting = uncategorized.plugins[id];
		const series =
			trendPlugins.get(id)?.series ??
			(waiting && buildSeries(decodeDownloads(dates, waiting.history), dates.at(-1)!));
		return series ? sumRange(series, 'week').value : null;
	};
	const totalRanks = rankByTotal(files, (id) =>
		decodeDownloads(dates, uncategorized.plugins[id]?.history ?? historyOf(id))
	);
	const trendsOf = (plugins: Array<{ id: string }>) =>
		buildTrends(
			plugins.flatMap(({ id }) => trendPlugins.get(id) ?? []),
			dates.at(-1)!
		);

	const twoByTwos = readTwoByTwos((id) => classifications[id]?.name, weekOf);
	for (const { category, title } of twoByTwos.values()) {
		if (!metrics.categories.some(({ id }) => id === category)) {
			throw new Error(`"${title}" is for an unknown category, ${category}`);
		}
	}

	// Every plugin that was ever counted, for the line of all downloads
	const sorted: Record<string, string> = JSON.parse(
		fs.readFileSync(join(PLACEMENTS_DIR, 'departed.json'), 'utf-8')
	);
	const everCounted: Array<{ categories: string[]; sums: DownloadSums }> = [...histories].flatMap(
		([category, { plugins }]) =>
			Object.entries(plugins).map(([id, history]) => ({
				categories: [category, ...(classifications[id]?.alsoIn ?? [])],
				sums: sumsOf(decodeDownloads(dates, history), dates)
			}))
	);
	const inHistories = new Set([...histories.values()].flatMap(({ plugins }) => Object.keys(plugins)));
	for (const [id, { category, history }] of [
		...Object.entries(departed.plugins).map(([id, one]) => [id, { ...one, category: sorted[id] ?? one.category }] as const),
		...Object.entries(uncategorized.plugins).map(([id, one]) => [id, { ...one, category: undefined }] as const)
	]) {
		if (inHistories.has(id)) continue;
		everCounted.push({ categories: category ? [category] : [], sums: sumsOf(decodeDownloads(dates, history), dates) });
	}

	const explore = (id: string, name: string, plugins: Array<{ id: string }>) => {
		const listed = plugins.flatMap(({ id }) => {
			const plugin = trendPlugins.get(id);
			if (!plugin) return [];
			const { description } = classifications[id];
			return [{ ...plugin, description, points: decodeDownloads(dates, historyOf(id)) }];
		});
		const series = listed.map(({ series }) => series);
		const together = addSums(
			everCounted.flatMap(({ categories, sums }) => (id === ALL || categories.includes(id) ? [sums] : [])),
			dates
		);
		const data = buildExplorer(id, listed, trendsOf(plugins).all, dates.at(-1)!, dates[0], (range) =>
			allDownloads(together, dates, range)
		);
		write(`explorer/${id}`, data);
		const periods = Object.fromEntries(
			EXPLORER_RANGES.map((range) => {
				const total = data.periods[range].total.value;
				if (range === 'all') {
					const downloads = series.reduce((sum, { total }) => sum + total, 0);
					return [range, { downloads, change: null, added: data.periods.all.new.count, total }];
				}
				const { value, change } = addUpPeriod(series, range);
				return [range, { downloads: value, change, added: data.periods[range].new.count, total }];
			})
		) as ExplorerCategory['periods'];
		return { data, category: { id, name, pluginCount: plugins.length, periods } };
	};
	const explorerCategories: ExplorerCategory[] = [];

	for (const category of categories) {
		if (!histories.has(category.id)) {
			throw new Error(`No plugin history for category ${category.id}`);
		}

		const others = alsoListed.get(category.id) ?? [];
		const ranked = [...category.plugins, ...others].sort(
			(a, b) => (weekOf(b.id) ?? 0) - (weekOf(a.id) ?? 0) || b.downloads - a.downloads
		);
		for (const plugin of category.plugins) dailyDownloads.set(plugin.id, plugin.dailyDownloads);

		const byWeek = ranked
			.flatMap(({ id, name }) => {
				const week = weekOf(id);
				return week === null ? [] : [{ id, name, week }];
			})
			.sort((a, b) => b.week - a.week);
		const leaders = byWeek.slice(0, CATEGORY_LEADER_COUNT);
		weekLeaders.set(category.id, leaders);
		const places: Place[] = [];
		for (const [i, { id, name, week }] of byWeek.entries()) {
			const above = places[i - 1];
			places.push({ id, name, value: week, rank: above?.value === week ? above.rank : i + 1 });
		}
		const ties = countTies(places);
		for (const [i, { id, rank, value }] of places.entries()) {
			if (classifications[id].category !== category.id) continue;
			categoryWeeks.set(id, {
				rank,
				of: places.length,
				tied: ties.get(value)!,
				around: placesAround(places, i)
			});
		}

		const plugins: CategoryPlugin[] = ranked.map((plugin) => {
			const downloads = decodeDownloads(dates, historyOf(plugin.id));
			const metadata = classifications[plugin.id];
			return {
				id: plugin.id,
				name: plugin.name,
				author: metadata?.author || '',
				description: metadata?.description || '',
				totalDownloads: downloads.at(-1)?.count ?? 0,
				week: weekOf(plugin.id),
				category: category.id,
				subcategories: (metadata?.subcategories ?? []).filter(
					(id) => subcategoryById.get(id)?.category === category.id
				),
				tags: metadata?.tags || [],
				birthdate: downloads[0]?.date ?? null
			};
		});
		write(`category-plugins/${category.id}`, plugins);
		if (plugins.length) explorerCategories.push(explore(category.id, category.name, plugins).category);

		const topPlugins = plugins.slice(0, TOP_PLUGIN_COUNT);
		const replay = buildReplay(
			plugins.flatMap(({ id }) => trendPlugins.get(id) ?? []),
			dates.at(-1)!
		);
		write(`replay/${category.id}`, replay);
		write(`categories/${category.id}`, {
			category: {
				id: category.id,
				name: category.name,
				description: category.description,
				pluginCount: plugins.length,
				alsoListedCount: others.length
			},
			subcategories: countSubcategories(subcategories, category.id, plugins),
			categoryCards: prepareCategoryStats(
				{
					name: category.name,
					weekDownloads: byWeek.reduce((total, { week }) => total + week, 0),
					totalDownloads: ranked.reduce((total, { downloads }) => total + downloads, 0),
					totalPlugins: plugins.length
				},
				plugins,
				byWeek.slice(0, CARD_LEADERS),
				dates.at(-1)!
			),
			topPlugins,
			trends: trendsOf(plugins),
			twoByTwos: [...twoByTwos.values()].filter(
				(chart) => chart.category === category.id && !chart.subcategory
			),
			replay: openReplay(replay),
			allCategories
		} satisfies CategoryPageData);
	}

	const { growth, weeks: growthWeeks } = buildCategoryGrowth(
		dates,
		allCategories,
		oncePerPlugin(classifications, histories, departed, dates)
	);
	write('periods/category-growth', growthWeeks satisfies GrowthWeeks);

	write('categories', {
		typical,
		growth,
		categories: layOutTiles(
			filled
				.map(({ id, name, description, pluginCount, totalDownloads, plugins }) => {
					const series = plugins.flatMap(({ id }) => trendPlugins.get(id)?.series ?? []);
					const compared = series.flatMap((series) => sumRange(series, 'week').compared ?? []);
					const total = (key: 'value' | 'previous') =>
						compared.reduce((sum, week) => sum + week[key], 0);
					return {
						id,
						name,
						description,
						pluginCount,
						totalDownloads,
						value: series.reduce((sum, one) => sum + (sumRange(one, 'week').value ?? 0), 0),
						change: total('previous') ? total('value') / total('previous') - 1 : null,
						weeks: Array.from({ length: LINE_WEEKS }, (_, i) =>
							series.reduce((sum, { weekly }) => sum + (weekly.at(i - LINE_WEEKS) ?? 0), 0)
						),
						noteLength: 4,
						// The page lists every category from here, so none may be dropped
						keep: true
					};
				})
				.sort((a, b) => b.value - a.value),
			'full'
		),
		dataDate: dates.at(-1)!,
		totalPlugins: categories.reduce((sum, c) => sum + c.pluginCount, 0),
		totalDownloads: categories.reduce((sum, c) => sum + c.totalDownloads, 0),
		lastUpdated: metrics.lastUpdated
	} satisfies CategoriesPageData);

	const seriesOf = (plugins: Array<{ id: string }>) =>
		plugins.flatMap(({ id }) => trendPlugins.get(id)?.series ?? []);
	write(
		'periods/categories',
		longerPeriods((period) => ({
			typical: typicalOf(period),
			tiles: layOutTiles(
				filled
					.map(({ id, name, plugins }) => ({
						id,
						name,
						...addUpPeriod(seriesOf(plugins), period),
						noteLength: 5
					}))
					.sort((a, b) => b.value - a.value),
				'full'
			)
		}))
	);
	write(
		'periods/category-lines',
		Object.fromEntries(
			filled.map(({ id, plugins }) => {
				const lines = seriesOf(plugins).map(({ weekly }) => weekly);
				const length = Math.max(...lines.map((line) => line.length));
				return [
					id,
					Array.from({ length }, (_, i) =>
						lines.reduce((sum, line) => sum + (line.at(i - length) ?? 0), 0)
					)
				];
			})
		) satisfies CategoryLines
	);

	writeSubcategories(
		subcategories,
		categoryNames,
		(id) => {
			const plugin = trendPlugins.get(id);
			if (!plugin || !counted.has(id)) return [];
			const { description } = classifications[id];
			return [
				{
					...plugin,
					description,
					releases: newReleases(historyOf(id)!.versions)
				}
			];
		},
		(id) => (classifications[id] ?? departed.plugins[id] ?? uncategorized.plugins[id])?.name,
		(id) => classifications[id].subcategories,
		Object.keys(classifications),
		dates.at(-1)!,
		twoByTwos
	);

	const replayOfAll = buildReplay([...trendPlugins.values()], dates.at(-1)!);
	write('replay/all', replayOfAll);
	write('leaders', {
		trends: buildTrends([...trendPlugins.values()], dates.at(-1)!, MAX_LINES),
		replay: openReplay(replayOfAll)
	} satisfies LeadersPageData);

	// The picture can be arranged by category, so a plugin that waits for one isn't in it yet
	const byArrival = directory.plugins
		.filter(({ birthdate, category }) => birthdate && categoryNames.has(category))
		.sort((a, b) => a.birthdate!.localeCompare(b.birthdate!) || a.id.localeCompare(b.id));
	const skyPlaces = new Map(byArrival.map(({ id }, at) => [id, at]));
	const skyTop = Math.max(...byArrival.map(({ downloads }) => downloads));
	const reviewed = byArrival.findIndex(({ birthdate }) => birthdate! >= AUTOMATIC_REVIEW_DATE);
	const years = [...new Set(byArrival.map(({ birthdate }) => birthdate!.slice(0, 4)))];
	const sky: SkyData = {
		dataDate: dates.at(-1)!,
		count: byArrival.length,
		heights: packHeights(byArrival.map(({ downloads }) => skyHeight(downloads, skyTop))),
		top: skyTop,
		reviewed: reviewed < 0 ? byArrival.length : reviewed,
		years: years.map((year) => ({
			year,
			at: byArrival.findIndex(({ birthdate }) => birthdate!.startsWith(year))
		}))
	};
	write('sky', sky);
	write('sky-plugins', {
		dataDate: dates.at(-1)!,
		ids: byArrival.map(({ id }) => id),
		names: byArrival.map(({ name }) => name),
		totals: byArrival.map(({ downloads }) => downloads),
		weeks: byArrival.map(({ id }) => weekOf(id)),
		arrived: byArrival.map(({ birthdate }) => birthdate!)
	} satisfies SkyPlugins);
	write(
		'sky-more',
		skyMore(byArrival, dates.at(-1)!, (id) => classifications[id]?.repo, (id) => maintenance[id]?.stars)
	);
	write(
		'little-known',
		littleKnown(
			directory.plugins.map(({ id, downloads }) => {
				const { stars, archived, latestReleaseAt, lastHumanCommitAt } = maintenance[id] ?? {};
				const updated = Math.max(...[latestReleaseAt, lastHumanCommitAt].map((date) => Date.parse(date ?? '') || 0));
				return { id, downloads, stars, archived, updated };
			}),
			JSON.parse(fs.readFileSync('src/lib/data/little-known-plugins.json', 'utf8')).plugins,
			Date.parse(dates.at(-1)!)
		)
	);

	const sameAge = compareAtSameAge([
		...metrics.categories.flatMap((category) =>
			category.plugins.map(({ id }) => ({
				id,
				listed: classifications[id].birthdate,
				points: decodeDownloads(dates, historyOf(id))
			}))
		),
		...Object.entries(uncategorized.plugins).map(([id, { firstListed, history }]) => ({
			id,
			listed: firstListed,
			points: decodeDownloads(dates, history)
		}))
	]);

	const fileTotals = new Map(files.map(({ id, downloads }) => [id, downloads.total]));
	const makers = buildMakers(
		[
			...ids
				.filter((id) => !departed.plugins[id])
				.map((id): PluginSource => {
					const { name, author, earlierAuthor, description, category, repo } = classifications[id];
					const history = historyOf(id);
					return {
						id,
						name,
						author,
						earlierAuthor,
						description,
						category: { id: category, name: categoryNames.get(category) ?? category },
						repo,
						total: fileTotals.get(id) ?? null,
						history,
						points: decodeDownloads(dates, history),
						stars: maintenance[id]?.stars
					};
				}),
			...[uncategorized, departed].flatMap(({ plugins }) =>
				Object.entries(plugins).map(
					([id, plugin]): PluginSource => ({
						id,
						name: plugin.name,
						author: plugin.author,
						description: plugin.description,
						repo: plugin.repo,
						total: plugin.totalDownloads,
						history: plugin.history,
						points: decodeDownloads(dates, plugin.history),
						lastListed: departed.plugins[id]?.lastListed
					})
				)
			)
		],
		readJson<MakersFile>('makers.json'),
		dates.at(-1)!
	);
	const profiles = readJson<Record<string, MakerProfile>>('maker-profiles.json');
	const makerOf = new Map<string, string>();
	for (const maker of makers) {
		for (const { id } of [...maker.plugins, ...maker.departed]) {
			makerOf.set(id, maker.login.toLowerCase());
		}
	}
	/** Read by the pages that are built once per deploy */
	write('maker-of', Object.fromEntries(makerOf));

	// In threads of their own, while everything below is worked out here. They need to know the makers first.
	const changesPages = writeChanges(
		[
			...ids.map((id) => ({ id, ...classifications[id], history: historyOf(id) })),
			...Object.entries(uncategorized.plugins).map(([id, plugin]) => ({ id, ...plugin })),
			...Object.entries(departed.plugins).map(([id, plugin]) => ({ id, ...plugin }))
		],
		makerOf,
		dates.at(-1)!
	);
	// Awaited further down. Without this, a failure before then would stop the build without a message.
	changesPages.catch(() => {});

	const directoryData: DirectoryPageData = {
		dataDate: dates.at(-1)!,
		plugins: directory.plugins.map((plugin) => {
			const weekly = trendPlugins.get(plugin.id)?.series.weekly ?? [];
			return {
				...plugin,
				maker: makerOf.get(plugin.id),
				sky: skyPlaces.get(plugin.id),
				week: weekOf(plugin.id),
				weeks: packLine(Array.from({ length: LINE_WEEKS }, (_, i) => weekly.at(i - LINE_WEEKS) ?? null)),
				// Empty while a new plugin waits for its category
				categoryName: categoryNames.get(plugin.category) ?? ''
			};
		}),
		allCategories: namedCategories(
			directory.plugins.map((plugin) => plugin.category),
			categoryNames
		),
		subcategories: Object.fromEntries(
			allCategories.map(({ id }) => [
				id,
				countSubcategories(subcategories, id, directory.plugins)
			])
		)
	};
	write('directory', directoryData);
	write('directory-opening', directoryPage(directoryData, OPENING_VIEW, sky));

	const activeMakers = makers.filter(({ week }) => week !== null);
	write('makers', {
		typical,
		dataDate: dates.at(-1)!,
		makers: activeMakers.map(({ login, rank, name, plugins, week, change, total }) => ({
			login,
			place: rank?.rank,
			name,
			plugins: plugins.length,
			top: { id: plugins[0].id, name: plugins[0].name },
			week: week!,
			change,
			total
		})),
		tiles: layOutTiles(
			activeMakers.filter(({ several }) => several).slice(0, MAKER_TILES).map(({ login, name, week, change }) => ({
				id: login.toLowerCase(),
				name,
				value: week!,
				change,
				noteLength: 5
			})),
			'full'
		)
	} satisfies MakersIndex);
	write(
		'periods/makers',
		longerPeriods((period) => ({
			typical: typicalOf(period),
			tiles: layOutTiles(
				activeMakers
					.map(({ login, name, plugins }) => ({
						id: login.toLowerCase(),
						name,
						...addUpPeriod(seriesOf(plugins), period),
						noteLength: 6
					}))
					.sort((a, b) => b.value - a.value)
					.slice(0, MAKER_TILES),
				'full'
			)
		}))
	);
	const accounts: MakersFile['accounts'] = JSON.parse(fs.readFileSync(MAKERS_RAW_FILE, 'utf-8'));
	const unlistedPlacements: Record<string, string[]> = JSON.parse(fs.readFileSync(UNLISTED_PLACEMENTS_FILE, 'utf-8'));
	const unlisted = buildUnlisted(
		makers,
		{
			makers: Object.values(accounts).filter(({ unlisted }) => unlisted).length,
			of: Object.keys(accounts).length
		},
		(repo) =>
			[...new Set((unlistedPlacements[repo] ?? []).flatMap((id) => subcategoryById.get(id)?.category ?? []))].map(
				(id) => ({ id, name: categoryNames.get(id) ?? id })
			)
	);
	write('unlisted', {
		...unlisted,
		categories: layOutTiles(
			// A category can only be picked if it has a tile
			countCategories(unlisted.plugins).map((category) => ({ ...category, noteLength: 3, keep: true })),
			'flat'
		)
	} satisfies UnlistedPageData);
	write('maker-names', buildMakerNames(makers));
	// Accounts whose plugins moved to another one: to its page, or else to the plugin's
	const withPage = new Set(makers.map(({ login }) => login.toLowerCase()));
	write(
		'makers-moved',
		Object.fromEntries(
			Object.entries(readJson<MakersFile>('makers.json').moved ?? {}).map(([login, id]) => {
				const maker = makerOf.get(id);
				return [
					login,
					maker && withPage.has(maker)
						? `/makers/${encodeURIComponent(maker)}`
						: `/plugins/${encodeURIComponent(id)}`
				];
			})
		)
	);

	const newestIn = (dir: string) => {
		const files = fs.readdirSync(dir).filter((file) => file.endsWith('.json'));
		return JSON.parse(fs.readFileSync(join(dir, files.sort().at(-1)!), 'utf-8'));
	};
	const makerLogins = new Set(makers.map(({ login }) => login.toLowerCase()));
	const themeColors = JSON.parse(fs.readFileSync(THEME_COLORS_FILE, 'utf-8'));
	const themes = prepareThemes(
		newestIn(THEMES_DIR),
		newestIn(THEME_COUNTS_DIR),
		themeColors,
		(login) => makerLogins.has(login)
	);
	write('themes', { ...themes, themes: themes.themes.slice(0, IN_CHART) });
	write('all-themes', themes);
	const photographed = JSON.parse(fs.readFileSync(THEME_PHOTOGRAPHS_FILE, 'utf-8'));
	const departedThemes = JSON.parse(fs.readFileSync(DEPARTED_THEMES_FILE, 'utf-8'));
	for (const page of prepareThemePages(themes, themeColors, photographed, departedThemes)) {
		write(`themes/${page.theme.id}`, page);
	}

	const named = (plugins: Record<string, { name: string }>) =>
		Object.entries(plugins).map(([id, { name }]) => ({ id, name }));
	const pluginNames = buildPluginNames(
		[
			// A plugin without history has no page to lead to
			...ids.filter(historyOf).map((id) => ({ id, name: classifications[id].name })),
			...named(uncategorized.plugins)
		],
		named(departed.plugins)
	);
	const writeUpOf = (id: string, repo?: string) => {
		const profile = readProfile(id);
		return profile && prepareWriteUp(profile, repo, pluginNames);
	};

	const candidate = (
		id: string,
		plugin: Pick<Candidate, 'name' | 'description' | 'tags' | 'alsoIn'> & { category?: string | null },
		history: PluginHistory | undefined,
		series = history && buildSeries(decodeDownloads(dates, history), dates.at(-1)!)
	): Candidate => {
		const { week, change } = series ? weekAndChange(series) : { week: null, change: null };
		return {
			id,
			name: plugin.name,
			description: plugin.description,
			category: plugin.category || undefined,
			alsoIn: plugin.alsoIn,
			tags: plugin.tags,
			profile: readProfile(id),
			week,
			change,
			weeks: series ? fullWeeks(series).slice(-NEXT_WEEKS) : [],
			long: series ? {
				month: lineValues(series, 'month', MONTH_DAYS).map((v) => (v === null ? null : Math.round(v))),
				all: fullWeeks(series)
			} : undefined,
			since: history ? dates[history.start] : '',
			version: (history && newReleases(history.versions).at(-1)?.[1]) ?? null
		};
	};
	const listed = [
		// A plugin without history has no page to lead to
		...ids
			.filter((id) => historyOf(id) && !departed.plugins[id])
			.map((id) => candidate(id, classifications[id], historyOf(id), trendPlugins.get(id)?.series)),
		...Object.entries(uncategorized.plugins).map(([id, plugin]) =>
			candidate(id, plugin, plugin.history)
		)
	];
	const listedIds = new Set(listed.map(({ id }) => id));
	const candidates = new Map(listed.map((plugin) => [plugin.id, plugin]));
	const places = weeklyPlaces(listed);
	write('category-leaders', categoryLeaders(listed, places));
	const awards = writeAwards(
		(id) => blockedPlugins.has(id),
		new Map([
			...subcategories.map((one) => [one.id, `/categories/${one.category}/${one.id}`] as const),
			...categories.map(({ id }) => [id, `/categories/${id}`] as const)
		])
	);
	const visitorLoadouts = readLoadouts(JSON.parse(fs.readFileSync(VISITOR_LOADOUTS_FILE, 'utf8')));
	const haveLoadout = new Set(visitorLoadouts.map(({ who }) => who.toLowerCase()));
	for (const maker of makers) {
		const login = maker.login.toLowerCase();
		const [own, ...others] = maker.plugins
			.flatMap(({ id }) => candidates.get(id) ?? [])
			.filter(({ week, weeks }) => week && weeks.length > 1)
			.slice(0, MAKER_COMPARED)
			.map((plugin) => compared(plugin, places));
		const category = candidates.get(own?.id)?.category;
		const compare = others.length
			? { own, others, category: category && { id: category, name: categoryNames.get(category) ?? category } }
			: undefined;
		const won = maker.plugins
			.flatMap(({ id, name }) => (awards.get(id) ?? []).map((award) => ({ ...award, plugin: name })))
			.sort((a, b) => b.month.localeCompare(a.month) || b.plugins - a.plugins);
		write(`makers/${login}`, {
			...maker,
			profile: profiles[login],
			loadout: haveLoadout.has(login) || undefined,
			compare,
			awards: won.length ? won : undefined
		});
	}
	const longPlaces = (range: 'month' | 'all') =>
		placesOverTime(new Map(listed.map(({ id, long }) => [id, long?.[range] ?? []])));
	const [monthPlaces, allPlaces] = [longPlaces('month'), longPlaces('all')];
	const tracksOf = (id: string): PluginPageData['tracks'] => {
		const long = candidates.get(id)?.long;
		return (
			long && {
				month: { values: long.month, places: monthPlaces.get(id)! },
				all: { values: long.all, places: allPlaces.get(id)! }
			}
		);
	};
	const foundNext = findNextPlugins(
		[
			...listed,
			...Object.entries(departed.plugins)
				.filter(([id]) => !listedIds.has(id))
				.map(([id, plugin]) => candidate(id, plugin, undefined))
		],
		listed,
		JSON.parse(fs.readFileSync(PAIRS_FILE, 'utf-8')) as PluginPairs,
		dates.at(-1)!,
		places
	);
	foundNext.catch(() => {}); // Awaited last, as with the pages of changes

	const dataDate = dates.at(-1)!;
	const weekStart = toDate(toDay(dataDate) - 6);
	const newPlugins = [
		...ids.map((id) => ({ id, ...classifications[id], history: historyOf(id) })),
		...Object.entries(uncategorized.plugins).map(([id, plugin]) => ({ id, ...plugin }))
	].flatMap(({ id, name, author, description, category, history }): NewPlugin[] => {
		const points = decodeDownloads(dates, history);
		if (!points.length || points[0].date < weekStart) return [];
		return [
			{
				id,
				name,
				author,
				maker: makerOf.get(id),
				description,
				category: category
					? { id: category, name: categoryNames.get(category) ?? category }
					: undefined,
				date: points[0].date,
				downloads: points.at(-1)!.count - points[0].count,
				counts: countsByDay(points)
			}
		];
	});
	newPlugins.sort((a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name));
	const arrivalsIn = new Map<string, { id: string; name: string; value: number; noteLength: number }>();
	for (const { category } of newPlugins) {
		if (!category) continue;
		const entry = arrivalsIn.get(category.id) ?? {
			...category,
			value: 0,
			noteLength: 2,
			// A category can only be picked if it has a tile
			keep: true
		};
		arrivalsIn.set(category.id, { ...entry, value: entry.value + 1 });
	}
	write(
		'boom',
		prepareBoom(
			JSON.parse(fs.readFileSync(BOOM_FILE, 'utf-8')),
			files.map(({ firstSeen }) => firstSeen)
		)
	);

	write('new', {
		dataDate,
		plugins: newPlugins,
		categories: layOutTiles(
			[...arrivalsIn.values()]
				.sort((a, b) => b.value - a.value)
				.map((category) => ({ ...category, keep: true })),
			'flat'
		)
	} satisfies NewPageData);

	const updated = [...trendPlugins.values()].flatMap(({ id, name, series }): UpdatedPlugin[] => {
		const history = historyOf(id)!;
		const [version, date] = newReleases(history.versions).at(-1) ?? [];
		if (!version || !date || date < weekStart || dates[history.start] >= weekStart) return [];
		// A version that was there when counts resumed can be older than that day
		if (history.counts[dates.indexOf(date) - history.start - 1] == null) return [];
		return [{ id, name, version, date, totalDownloads: series.total }];
	});
	updated.sort((a, b) => b.totalDownloads - a.totalDownloads);
	const newestFirst = (plugins: UpdatedPlugin[]) =>
		[...plugins].sort((a, b) => b.date.localeCompare(a.date) || b.totalDownloads - a.totalDownloads);
	const updateWaves = newestFirst(updated.slice(0, UPDATES_COUNT)).map((plugin): UpdateWave => {
		const daily = knownDays(trendPlugins.get(plugin.id)!.series);
		const last = toDay(dataDate);
		return {
			...plugin,
			daily: Array.from({ length: WAVE_DAYS }, (_, i) => daily[daily.length - WAVE_DAYS + i] ?? null),
			releases: newReleases(historyOf(plugin.id)!.versions)
				.map(([, date]) => WAVE_DAYS - 1 - (last - toDay(date)))
				.filter((index) => index >= 0)
		};
	});
	const perDay = (counts: Array<number | null>) =>
		counts.reduce<number>((sum, count) => sum + (count ?? 0), 0) / counts.length;
	const waves = updateWaves.flatMap(({ id, daily, releases }) => {
		const release = releases.at(-1)!;
		// A version from the last two days has had no time to spread
		if (release > WAVE_DAYS - 3 || release < 7) return [];
		if (daily.slice(release - 7).includes(null)) return [];
		const before = Math.round(perDay(daily.slice(release - 7, release)));
		const after = Math.round(perDay(daily.slice(release)));
		return before >= WAVE_MIN_DOWNLOADS && after > before ? [{ id, before, after }] : [];
	});
	write('updates', {
		dataDate,
		count: updated.length,
		plugins: updateWaves,
		waves: waves.sort((a, b) => b.after / b.before - a.after / a.before).slice(0, WAVE_COUNT)
	} satisfies UpdatesPageData);

	const byWeek = [...trendPlugins.values()].flatMap(({ id, name, series }) => {
		const { week, ...change } = weekAndChange(series);
		return week === null ? [] : [{ id, name, week, ...change }];
	}) satisfies WeekMover[];
	const climbing = byWeek
		.filter(({ week, change }) => week >= CLIMBING_MIN_DOWNLOADS && (change ?? 0) > 0)
		.sort((a, b) => b.change! - a.change!)
		.slice(0, CHANGE_COUNT);
	byWeek.sort((a, b) => b.week - a.week);
	const mostDownloaded = byWeek.slice(0, CHANGE_COUNT);
	const moversOver = (period: Period) => {
		const moves = [...trendPlugins.values()]
			.flatMap(({ id, name, series }) => {
				const compared = sumRange(series, period).compared;
				if (!compared?.previous) return [];
				const gain = compared.value - compared.previous;
				return [{ id, name, gain, change: gain / compared.previous }];
			})
			.sort((a, b) => b.gain - a.gain);
		const tile = ({ gain, ...plugin }: (typeof moves)[number]) => ({
			...plugin,
			value: Math.abs(gain),
			noteLength: `+${Math.abs(gain).toLocaleString('en-US')}`.length
		});
		return layOutSides(
			moves.filter(({ gain }) => gain > 0).slice(0, MOVER_COUNT).map(tile),
			moves.filter(({ gain }) => gain < 0).slice(-MOVER_COUNT).reverse().map(tile)
		);
	};
	write(
		'periods/movers',
		longerPeriods((period) => ({ typical: typicalOf(period), tiles: moversOver(period) }))
	);

	const recent = [...trendPlugins.values()]
		.flatMap(({ id, name, series }): ArrivalDot[] => {
			const downloads = weekOf(id);
			const age = toDay(dataDate) - toDay(series.start);
			return age < ARRIVAL_DAYS && downloads ? [{ id, name, date: series.start, downloads }] : [];
		})
		.sort((a, b) => b.downloads - a.downloads);
	// This week's plugins had less time, so they get dots of their own
	const newest = [
		...recent.filter(({ date }) => date < weekStart).slice(0, EARLIER_DOTS),
		...recent.filter(({ date }) => date >= weekStart).slice(0, NEWEST_DOTS)
	].sort((a, b) => b.downloads - a.downloads);

	write('this-week', {
		...prepareWeek(filled, files, weekLeaders),
		trends: trendsOf([...trendPlugins.values()]),
		changes: {
			updates: { count: updated.length, plugins: newestFirst(updated).slice(0, CHANGE_COUNT) },
			arrivals: newPlugins
				.slice(0, CHANGE_COUNT)
				.map(({ id, name, downloads }) => ({ id, name, downloads })),
			climbing,
			leaders: mostDownloaded,
			typical,
			movers: moversOver('week'),
			newest,
			places: prepareLeaderPlaces([...trendPlugins.values()])
		}
	} satisfies ThisWeekPageData);

	const knownPlugin = (id: string): KnownPlugin | undefined => {
		const plugin = classifications[id]?.category ? classifications[id] : uncategorized.plugins[id];
		if (!plugin) return departed.plugins[id] && { name: departed.plugins[id].name, listed: false };
		const { name, category } = plugin;
		return {
			name,
			listed: true,
			category: category ? { id: category, name: categoryNames.get(category) ?? category } : undefined
		};
	};
	const sharedVaults = prepareVaults(readEntries(), readFound().vaults, knownPlugin, blockedPlugins);
	const everything = explore(
		ALL,
		'All categories',
		categories.flatMap(({ plugins }) => plugins)
	);
	write('home', {
		dataDate,
		opening: openingOf(everything.data, HOME_RANGE),
		categories: [
			everything.category,
			...explorerCategories.sort((a, b) => a.name.localeCompare(b.name))
		],
		updates: { count: updated.length, plugins: updateWaves.slice(0, HOME_LIST_COUNT) },
		arrivals: newPlugins
			.slice(0, HOME_LIST_COUNT)
			.map(({ id, name, description, date, downloads }) => ({
				id,
				name,
				description,
				date,
				downloads
			})),
		allTime: files
			.map(({ id, name, downloads }) => ({ id, name, downloads: downloads.total ?? 0 }))
			.sort((a, b) => b.downloads - a.downloads)
			.slice(0, ALL_TIME_COUNT),
		inUse: prepareInUse(
			JSON.parse(fs.readFileSync(USE_FILE, 'utf-8')) as VaultUse,
			(id) => {
				const plugin = trendPlugins.get(id);
				const downloads = plugin && sumRange(plugin.series, 'year').value;
				return downloads ? { name: plugin.name, downloads } : null;
			},
			sharedVaults.list.vaults.length
		)
	} satisfies HomePageData);

	write(
		'departed',
		Object.entries(departed.plugins)
			.sort(([, a], [, b]) => (b.totalDownloads ?? 0) - (a.totalDownloads ?? 0))
			.map(([id, { name, description, lastListed }]) => ({
				id,
				name,
				description,
				lastListed
			})) satisfies DepartedSearchEntry[]
	);

	/** The last day a first count can fall on and still leave two full weeks */
	const comparableFrom = toDate(toDay(dataDate) - 14);
	const releasesFrom = firstDay(dataDate, RELEASE_DAYS);
	const follow = (
		id: string,
		plugin: { name: string; author: string; repo?: string },
		history: PluginHistory | undefined
	): FollowedPlugin => {
		const series = history && buildSeries(decodeDownloads(dates, history), dataDate);
		const versions = history ? readReleases(history, dates, releasesFrom) : {};
		return {
			id,
			name: plugin.name,
			author: plugin.author,
			maker: makerOf.get(id),
			...(series ? weekAndChange(series) : { week: null, change: null }),
			...versions,
			since: series && series.start > comparableFrom ? series.start : undefined,
			repo: versions.releases && plugin.repo
		};
	};
	const totals = new Map(files.map(({ id, downloads }) => [id, downloads.total ?? 0]));
	const followable: FollowedPlugin[] = [
		...ids.map((id) => follow(id, classifications[id], historyOf(id))),
		...Object.entries(uncategorized.plugins).map(([id, plugin]) =>
			follow(id, plugin, plugin.history)
		)
	]
		.filter(({ id }) => totals.has(id) && !departed.plugins[id])
		.sort((a, b) => totals.get(b.id)! - totals.get(a.id)!);
	const everyPlugin: FollowingData = {
		dataDate,
		plugins: [
			...followable,
			...Object.entries(departed.plugins).map(([id, { name, author, lastListed }]) => ({
				id,
				name,
				author,
				maker: makerOf.get(id),
				week: null,
				change: null,
				lastListed
			}))
		]
	};
	write('following', packFollowing(everyPlugin));
	write('following-example', {
		dataDate,
		plugins: followable.slice(0, EXAMPLE_COUNT)
	} satisfies FollowingData);
	write('plugin-names', pluginNames);

	// The plugins' own pages come last, because they wait for the threads
	const [releases, nextPlugins] = await Promise.all([changesPages, foundNext]);
	for (const { login, name, plugins, departed: gone } of makers) {
		const known = plugins.flatMap(({ id }) => candidates.get(id) ?? []);
		for (const { id } of [...plugins, ...gone]) {
			const next = nextPlugins.get(id);
			const byMaker = sameMaker(id, known);
			if (next && byMaker) {
				next.maker = {
					login,
					name,
					count: plugins.length,
					plugins: byMaker.plugins,
					tiles: byMaker.tiles && layOutTiles(byMaker.tiles, 'flat')
				};
			}
		}
	}

	for (const twoByTwo of twoByTwos.values()) {
		for (const { id, stands } of twoByTwo.plugins) {
			const next = nextPlugins.get(id);
			if (!next) continue;
			// A plugin in two charts shows the one of its own category
			if (next.twoByTwo && twoByTwo.category !== classifications[id].category) continue;
			next.twoByTwo = { ...chartOnly(twoByTwo), stands };
		}
	}

	// Of two lines by one person about one plugin, the newer one counts
	const said = linesByPlugin(
		[...readLines(JSON.parse(fs.readFileSync(VISITOR_LINES_FILE, 'utf8'))), ...linesOf(visitorLoadouts)].sort((a, b) =>
			b.date.localeCompare(a.date)
		),
		classifications
	);
	const loadouts = prepareLoadouts(
		visitorLoadouts,
		(id) => {
			const plugin = knownPlugin(id);
			return plugin && { ...plugin, owner: classifications[id]?.repo?.split('/')[0] };
		},
		blockedPlugins,
		makerLogins
	);
	const turnedOn = turnedOnBy(visitorLoadouts);
	write('loadouts', loadouts.map(cardOf));
	for (const loadout of loadouts) write(`loadouts/${loadout.who.toLowerCase()}`, loadout);
	write('shared-vaults', sharedVaults.list);
	for (const page of sharedVaults.pages) write(`vaults/${page.vault.id}`, page);

	const relayJobs = classifications[RELAY]?.subcategories ?? [];
	for (const id of ids) {
		const metadata = classifications[id];
		write(`plugins/${id}`, {
			awards: awards.get(id),
			said: said.get(id),
			turnedOn: turnedOn.get(id),
			vaults: sharedVaults.seen(id),
			besideRelay:
				(!/^no-instructions\//i.test(metadata.repo ?? '') &&
					metadata.subcategories?.some((job) => relayJobs.includes(job))) ||
				undefined,
			writeUp: writeUpOf(id, metadata.repo),
			metadata,
			categoryName: categoryNames.get(metadata.category),
			alsoIn: (metadata.alsoIn ?? []).map((id) => ({
				id,
				name: categoryNames.get(id) ?? id
			})),
			subcategories: (metadata.subcategories ?? []).flatMap((id) => {
				const one = subcategoryById.get(id);
				return one ? [{ id, name: one.name, category: one.category }] : [];
			}),
			dailyDownloads: dailyDownloads.get(id) ?? 0,
			categoryWeek: categoryWeeks.get(id),
			totalRank: totalRanks.get(id),
			sameAge: sameAge.get(id),
			history: histories.get(metadata.category)?.plugins[id] ?? null,
			maintenance: maintenance[id],
			releases: releases.get(id),
			maker: makerOf.get(id),
			next: nextPlugins.get(id),
			tracks: tracksOf(id)
		} satisfies PluginPageData);
	}

	const writeRecord = (
		id: string,
		plugin: PluginRecord & { firstListed: string },
		dailyDownloads: number,
		extra: Pick<PluginPageData, 'departure' | 'maintenance'>
	) => {
		const { name, author, description, repo, category, tags, totalDownloads, history } = plugin;
		write(`plugins/${id}`, {
			awards: awards.get(id),
			metadata: {
				name,
				author,
				description,
				category: category ?? '',
				tags,
				repo,
				birthdate: plugin.firstListed,
				dailyDownloads,
				totalDownloads: totalDownloads ?? 0
			},
			categoryName: category && categoryNames.get(category),
			dailyDownloads,
			totalRank: totalRanks.get(id),
			sameAge: sameAge.get(id),
			history,
			releases: releases.get(id),
			maker: makerOf.get(id),
			next: nextPlugins.get(id),
			tracks: tracksOf(id),
			vaults: sharedVaults.seen(id),
			...extra
		} satisfies PluginPageData);
	};
	for (const [id, plugin] of Object.entries(uncategorized.plugins)) {
		const newToday = plugin.history.counts.at(-1) ?? 0;
		writeRecord(id, plugin, newToday, { maintenance: maintenance[id] });
	}
	for (const [id, plugin] of Object.entries(departed.plugins)) {
		const { firstListed, lastListed, missingSince, reason, issue, note, successor } = plugin;
		const { listDate } = departed;
		writeRecord(id, plugin, 0, {
			departure: { firstListed, lastListed, missingSince, reason, issue, note, successor, listDate }
		});
	}

	const made = <T>(path: string): T => readJson(`page-data/${path}.json`);
	const months = made<string[]>('awards');
	write(
		'answer-numbers',
		buildAnswerNumbers({
			categories: made('categories'),
			growthWeeks,
			categoryPeriods: made('periods/categories'),
			explorerCategories: made<HomePageData>('home').categories.filter(({ id }) => id !== ALL),
			movers: made('periods/movers'),
			leaders: made('leaders'),
			subcategories: subcategories
				.filter(({ id }) => fs.existsSync(join(OUTPUT_DIR, 'subcategories', `${id}.json`)))
				.map(({ id }) => made(`subcategories/${id}`)),
			explorers: [ALL, ...allCategories.map(({ id }) => id)]
				.filter((id) => fs.existsSync(join(OUTPUT_DIR, 'explorer', `${id}.json`)))
				.map((id) => made(`explorer/${id}`)),
			directory: made<DirectoryPageData>('directory').plugins,
			thisWeek: made('this-week'),
			leftThisWeek: readJson<{ left: number }>('this-week.json').left,
			newcomers: made('new'),
			updates: made('updates'),
			departed,
			makers: made('makers'),
			themes,
			boom: made('boom'),
			awards: months.length ? made(`awards/${months[0]}`) : undefined,
			pluginCounts: readJson<{ history: Array<{ date: string; count: number }> }>(
				'ecosystem-growth.json'
			).history
		})
	);

	console.log(
		`Page data generated: ${ids.length} plugins, ${Object.keys(departed.plugins).length} departed, ${categories.length} categories, ${[...releases.values()].filter(({ page }) => page).length} with release notes, data through ${dates.at(-1)}`
	);
}

await main();

/** Downloads since the first count, day by day */
function countsByDay(points: DownloadPoint[]): Array<number | null> {
	const first = toDay(points[0].date);
	const counts = new Array<number | null>(toDay(points.at(-1)!.date) - first + 1).fill(null);
	for (const { date, count } of points) counts[toDay(date) - first] = count - points[0].count;
	return counts;
}

/** Every listed plugin's place by total downloads, as in the files for agents */
function rankByTotal(
	files: PluginFile[],
	pointsOf: (id: string) => DownloadPoint[]
): Map<string, NonNullable<PluginPageData['totalRank']>> {
	const ranked = files
		.flatMap(({ id, name, downloads, rank }) =>
			rank ? [{ id, name, value: downloads.total ?? 0, rank: rank.overall }] : []
		)
		.sort((a, b) => a.rank - b.rank);
	const then = toDate(toDay(files[0].dataDate) - MOVE_DAYS);
	const moved = movedSince(
		ranked.map(({ id, value }) => ({
			id,
			now: value,
			before: pointsOf(id).findLast(({ date }) => date <= then)?.count ?? null
		}))
	);
	const ties = countTies(ranked);
	return new Map(
		ranked.map(({ id, rank, value }, i) => [
			id,
			{
				rank,
				of: ranked.length,
				moved: moved.get(id) ?? null,
				tied: ties.get(value)!,
				around: placesAround(ranked, i)
			}
		])
	);
}

function prepareLeaderPlaces(plugins: TrendPlugin[]): LeaderPlaces {
	const weekAgo = (weeks: number) => (plugin: TrendPlugin) => plugin.series.weekly.at(-1 - weeks) ?? null;
	const order = (weeks: number) =>
		plugins
			.filter((plugin) => weekAgo(weeks)(plugin) !== null)
			.sort((a, b) => weekAgo(weeks)(b)! - weekAgo(weeks)(a)!)
			.map(({ id }) => id);

	const weeks = Array.from({ length: LEADER_WEEKS }, (_, i) => order(LEADER_WEEKS - 1 - i));
	const [leader] = weeks.at(-1)!;
	let streak = 1;
	while (order(streak)[0] === leader) streak++;

	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	return {
		streak,
		plugins: weeks
			.at(-1)!
			.slice(0, LEADER_COUNT)
			.map((id) => {
				const { name, series } = byId.get(id)!;
				const ranks = weeks.map((ids) => ids.indexOf(id) + 1 || null);
				const counts = weeks.map((_, i) => series.weekly.at(i - weeks.length) ?? null);
				return { id, name, week: series.weekly.at(-1)!, ranks, counts };
			})
	};
}
