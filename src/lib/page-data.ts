/**
 * Small files holding exactly what one page needs, so that a page never has to download and
 * parse the full data files. Written by scripts/generate-page-data.ts on every build.
 *
 *   static/observatory/page-data/dates.json               collection days, shared by all plugins
 *   static/observatory/page-data/plugins/{id}.json        PluginPageData
 *   static/observatory/page-data/changes/{id}.json        ChangesPageData (src/lib/changes.ts), plugins with release notes
 *   static/observatory/page-data/categories/{id}.json     CategoryPageData
 *   static/observatory/page-data/category-plugins/{id}.json   CategoryPlugin[], the full table
 *   static/observatory/page-data/categories.json          CategoriesPageData
 *   static/observatory/page-data/directory.json           DirectoryPageData
 *   static/observatory/page-data/directory-opening.json   DirectoryPage (src/lib/directory-page.ts), /plugins as it opens
 *   static/observatory/page-data/category-leaders.json    Record<string, CategoryLeaders>, by category id
 *   static/observatory/page-data/little-known.json        LittleKnown[] (src/lib/little-known.ts), for the moon
 *   static/observatory/page-data/leaders.json             LeadersPageData, the most downloaded of all plugins
 *   static/observatory/page-data/periods/{chart}.json     LongerPeriods, fetched when someone picks a longer period
 *   static/observatory/page-data/periods/category-lines.json  CategoryLines, fetched the same way
 *   static/observatory/page-data/periods/category-growth.json  GrowthWeeks (src/lib/category-growth.ts), fetched the same way
 *   static/observatory/page-data/replay/{id}.json         Replay (src/lib/downloads/replay.ts) of a category or of "all", read by the browser
 *   static/observatory/page-data/sky.json                 SkyData (src/lib/downloads/sky.ts)
 *   static/observatory/page-data/sky-plugins.json         SkyPlugins, read by the browser
 *   static/observatory/page-data/home.json                HomePageData
 *   static/observatory/page-data/explorer/{id}.json       ExplorerData (src/lib/downloads/explorer.ts), read by the browser
 *   static/observatory/page-data/this-week.json           ThisWeekPageData
 *   static/observatory/page-data/new.json                 NewPageData
 *   static/observatory/page-data/boom.json                BoomPageData (src/lib/plugin-boom.ts)
 *   static/observatory/page-data/themes.json              ThemesData (src/lib/themes.ts), the themes in the chart
 *   static/observatory/page-data/all-themes.json          ThemesData, every theme, also read by the browser
 *   static/observatory/page-data/themes/{id}.json         ThemePageData, for the page of one theme
 *   static/observatory/page-data/updates.json             UpdatesPageData
 *   static/observatory/page-data/following.json           PackedFollowingData (src/lib/following.ts), every plugin
 *   static/observatory/page-data/following-example.json   FollowingData, a few popular plugins
 *   static/observatory/page-data/departed.json            DepartedSearchEntry[], for the site search
 *   static/observatory/page-data/makers.json              MakersIndex (src/lib/makers.ts)
 *   static/observatory/page-data/makers/{login}.json      MakerPageData, login in lowercase
 *   static/observatory/page-data/maker-names.json         name in an address to login
 *   static/observatory/page-data/makers-moved.json        login without a page to where its plugins are
 *   static/observatory/page-data/maker-of.json            plugin id to the login of its maker, for makers with a page
 *   static/observatory/page-data/answer-numbers.json      NumbersFile (src/lib/answer-numbers.ts), what the Observatory agent answers from
 *   static/observatory/page-data/plugin-names.json        name in an address to plugin id
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import type { InUse } from './in-use';
import type { SeenInVaults } from '$lib/shared-vaults';
import type { VisitorLine } from './visitor-lines';
import type { PluginAward } from './awards';
import type { CategoryGrowth } from './category-growth';
import type { CategoryPlugin } from './components/observatory/CategoryPluginsTable/types';
import type { MaintenanceRecord } from './components/observatory/PluginMaintenance/utils/maintenanceSignal';
import type { StatCard } from './components/observatory/shared/BaseStats/types';
import type { Departure } from './departed-plugins';
import type { TypicalChange } from './downloads/change';
import type { ExplorerCategory, ExplorerData } from './downloads/explorer';
import type { Period } from './downloads/series';
import type { ReplayOpening } from './downloads/replay';
import type { Trends } from './downloads/trends';
import type { WriteUp } from './plugin-profile';
import type { LongTracks, NextPlugins } from './next-plugins';
import type { Place } from './places';
import type { SameAge } from './same-age';
import type { CountedSubcategory, Subcategory } from './subcategories';
import type { TwoByTwo } from './two-by-two';
import type { PluginHistory } from './utils/plugin-history';

export const PAGE_DATA_PATH = '/observatory/page-data';

export interface PluginMetadata {
	name: string;
	author: string;
	/** The author before the plugin moved to another GitHub account */
	earlierAuthor?: string;
	description: string;
	category: string;
	/** Other categories that list the plugin, where it counts in full too */
	alsoIn?: string[];
	/** Main one first. `category` is the category of the first one. Empty when none fits. */
	subcategories?: string[];
	tags?: string[];
	repo?: string;
	birthdate: string;
	dailyDownloads: number;
	totalDownloads: number;
}

export interface PluginPageData {
	metadata: PluginMetadata;
	categoryName?: string;
	alsoIn: Array<{ id: string; name: string }>;
	/** What it does, main one first. The descriptions are left out. */
	subcategories?: Array<Omit<Subcategory, 'description'>>;
	/** From the category metrics, which the page shows in place of metadata.dailyDownloads */
	dailyDownloads: number;
	/** Its place in its category by downloads in the last seven days. Listed plugins only. */
	categoryWeek?: {
		rank: number;
		/** Plugins with a known count for the week */
		of: number;
		/** Other plugins with exactly the same number */
		tied: number;
		/** This plugin with those just above and below */
		around: Place[];
	};
	/** Its place among all listed plugins by total downloads, as in the files for agents */
	totalRank?: {
		rank: number;
		of: number;
		/** Places gained in four weeks, or lost when negative. null when it wasn't counted back then. */
		moved: number | null;
		tied: number;
		around: Place[];
	};
	/** Missing when too new, or when its age or early downloads are unknown */
	sameAge?: SameAge;
	/** null for a classified plugin with no history yet. It has a social image but no page. */
	history: PluginHistory | null;
	/** Set when the plugin is no longer in Obsidian's plugin list */
	departure?: Departure & { listDate: string };
	maintenance?: MaintenanceRecord;
	/** Set once the plugin's releases on GitHub have been collected */
	releases?: {
		repo: string;
		/** Whether /plugins/{id}/changes exists */
		page: boolean;
		/** Versions from Obsidian's counts that have no release on GitHub */
		missing: string[];
		/** The day GitHub gives for each version from Obsidian's counts */
		published: Record<string, string>;
		/** Versions that the maker marked as not ready for everyone */
		early: string[];
		/** What the recent versions have been about, when we have written a summary */
		headline?: string;
	};
	/** The address of its maker's page under /makers, for makers of several plugins */
	maker?: string;
	/** Monthly awards it won, newest first */
	awards?: PluginAward[];
	/** Our own words about it, for plugins that have been written up */
	writeUp?: WriteUp;
	/** What visitors told us about using it, or why they stopped */
	said?: VisitorLine[];
	/** Visitors who sent a loadout with it, but no reason */
	turnedOn?: string[];
	/** The vaults that people shared in which it is turned on */
	vaults?: SeenInVaults;
	/** It does a job that Relay does too, which we say because we make Relay */
	besideRelay?: boolean;
	/** Other plugins to go to from this one. Missing for a plugin without a page. */
	next?: NextPlugins;
	/** Its downloads over other time ranges, which compared.json hands out. Missing without counts. */
	tracks?: LongTracks;
}

export interface CategoryPageData {
	category: {
		id: string;
		name: string;
		description: string;
		/** Every plugin listed on the page */
		pluginCount: number;
		/** Listed here, but with another main category */
		alsoListedCount: number;
	};
	/** With the number of plugins on the page, largest first */
	subcategories: CountedSubcategory[];
	categoryCards: StatCard[];
	topPlugins: CategoryPlugin[];
	/** The chart: whichever plugins lead the category in each period */
	trends: Trends;
	/** For the categories whose plugins compete, see src/lib/two-by-two.ts */
	twoByTwos: TwoByTwo[];
	replay: ReplayOpening;
	allCategories: Array<{ id: string; name: string }>;
}

export type LeadersPageData = Pick<CategoryPageData, 'trends' | 'replay'>;

export interface CategoriesPageData {
	typical: TypicalChange | null;
	/** Each category's part of all downloads over time, with every plugin counted once */
	growth: CategoryGrowth;
	/** Most downloaded this week first */
	categories: Array<{
		id: string;
		name: string;
		description: string;
		pluginCount: number;
		totalDownloads: number;
		/** Downloads this week. A day that was not counted adds nothing, so the total can be too low. */
		value: number;
		/** Change on the week before, over the days counted in both weeks. 0.1 is 10% more. */
		change: number | null;
		/** Downloads in each of the last weeks, newest last */
		weeks: number[];
	} & Tiled>;
	/** Last day of the newest week */
	dataDate: string;
	totalPlugins: number;
	totalDownloads: number;
	lastUpdated: string;
}

export interface DirectoryPlugin {
	id: string;
	name: string;
	author: string;
	/** The author in Obsidian's list, often a GitHub handle. Only when it differs from `author`. */
	listedAuthor?: string;
	/** GitHub login in lowercase, when the maker has a page */
	maker?: string;
	description: string;
	downloads: number;
	dailyDownloads: number;
	birthdate?: string;
	/** Position in the picture of all plugins (src/lib/downloads/sky.ts). Missing without a day of arrival. */
	sky?: number;
	/** Downloads this week, too low when a day was not counted, or null when none was */
	week: number | null;
	/** Downloads in each of the last 26 weeks, packed by src/lib/downloads/packed-line.ts */
	weeks: string;
	category: string;
	categoryName: string;
	alsoIn?: string[];
	subcategories?: string[];
	tags: string[];
	lastUpdated?: number;
}

/** A plugin that is no longer in Obsidian's list, most downloaded first */
export interface DepartedSearchEntry {
	id: string;
	name: string;
	description: string;
	lastListed: string;
}

export interface DirectoryPageData {
	/** Last day of the newest week */
	dataDate: string;
	plugins: DirectoryPlugin[];
	allCategories: Array<{ id: string; name: string }>;
	/** By category id, with the number of plugins in each, largest first */
	subcategories: Record<string, CountedSubcategory[]>;
}

export interface NewPlugin {
	id: string;
	name: string;
	author: string;
	/** GitHub login in lowercase, when the maker has a page */
	maker?: string;
	description: string;
	category?: { id: string; name: string };
	/** Day of its first download count */
	date: string;
	/** Known downloads after the first count, which can include earlier ones */
	downloads: number;
	/** `downloads` on each day since the first count, starting at 0. null when a day was not counted. */
	counts: Array<number | null>;
}

/** Plugins first counted in the last seven days */
export interface NewPageData {
	dataDate: string;
	/** Most downloaded first */
	plugins: NewPlugin[];
	/** How many of them are in each category, largest first */
	categories: Array<Tiled & { id: string; name: string; value: number }>;
}

export interface UpdatedPlugin {
	id: string;
	name: string;
	version: string;
	/** Day the version first appeared in Obsidian's counts */
	date: string;
	totalDownloads: number;
}

/** A plugin on the page of updates, with its downloads around its new versions */
export interface UpdateWave extends UpdatedPlugin {
	/** Downloads on each of the last 28 days, newest last. null when a day was not counted. */
	daily: Array<number | null>;
	/** Indexes in `daily` of the days when a new version first appeared */
	releases: number[];
}

/** Plugins with a new version in the last seven days. New plugins are left out. */
export interface UpdatesPageData {
	dataDate: string;
	count: number;
	/** The most downloaded of them, latest version first */
	plugins: UpdateWave[];
	/** Releases with the biggest rise in downloads a day, as a percentage of the seven days before */
	waves: Array<{ id: string; before: number; after: number }>;
}

/** What changed in the last seven days, for /this-week */
export interface WeekChanges {
	updates: { count: number; plugins: UpdatedPlugin[] };
	arrivals: Array<Pick<NewPlugin, 'id' | 'name' | 'downloads'>>;
	/** Widely downloaded plugins that grew the most on the week before */
	climbing: WeekMover[];
	/** Most downloaded */
	leaders: WeekMover[];
	typical: TypicalChange | null;
	/** The biggest gains, then the biggest losses */
	movers: MoverTile[];
	/** Most downloaded this week first */
	newest: ArrivalDot[];
	places: LeaderPlaces;
}

export interface WeekMover {
	id: string;
	name: string;
	week: number;
	/** On the week before, over the days counted in both. 0.1 is 10% more. */
	change: number | null;
	/** Days that are missing from `week` */
	uncounted?: number;
}

/** x, y, width, height and font size of a tile, in hundredths of the chart's width */
export type TilePlace = [number, number, number, number, number];

export interface Tiled {
	/** The font size is negative when the name has to be cut short, and 0 when only the number fits */
	wide: TilePlace;
	/** null when a phone has no room for it */
	narrow: TilePlace | null;
}

export interface PeriodTile extends Tiled {
	id: string;
	name: string;
	value: number;
	/** On the period before, where 0.1 is 10% more. null when too much of it can't be compared. */
	change: number | null;
}

/** What a treemap of downloads shows for one period */
export interface PeriodTiles {
	typical: TypicalChange | null;
	tiles: PeriodTile[];
}

/** periods/*.json: fetched when someone picks a longer period than the week that the page holds */
export type LongerPeriods = Record<Exclude<Period, 'week'>, PeriodTiles>;

/** periods/category-lines.json: downloads a week since the first count, by category id */
export type CategoryLines = Record<string, number[]>;

export interface MoverTile extends Tiled {
	id: string;
	name: string;
	/** Downloads gained or lost on the week before, over the days counted in both, without a sign */
	value: number;
	/** The same as a share. -0.1 is 10% fewer. */
	change: number;
}

/** A plugin that arrived in the last four weeks */
export interface ArrivalDot {
	id: string;
	name: string;
	/** Day of its first download count */
	date: string;
	/** Downloads this week */
	downloads: number;
}

/** The most downloaded plugins, by their place in each of the last weeks */
export interface LeaderPlaces {
	/** Weeks in a row that the leader has been first, including this one */
	streak: number;
	plugins: Array<{
		id: string;
		name: string;
		week: number;
		/** Newest last. null when the plugin was not counted that week. */
		ranks: Array<number | null>;
		/** Downloads in the same weeks */
		counts: Array<number | null>;
	}>;
}

export interface WeekPlugin {
	id: string;
	name: string;
	category: { id: string; name: string };
	downloads: number;
	/** null when the plugin has no number for the day seven days before dataDate */
	last7Days: number | null;
}

export interface ThisWeekPageData {
	/** The last day the numbers cover */
	dataDate: string;
	mostDownloaded: WeekPlugin[];
	mostDownloadedThisWeek: WeekPlugin[];
	categories: Array<{
		id: string;
		name: string;
		pluginCount: number;
		/** The most downloaded in the last seven days */
		leaders: Array<{ id: string; name: string }>;
	}>;
	trends: Trends;
	changes: WeekChanges;
}

export interface HomePageData {
	/** The last day the numbers cover */
	dataDate: string;
	/** What the explorer shows before someone chooses something */
	opening: ExplorerData;
	/** Every plugin together, then the categories by name */
	categories: ExplorerCategory[];
	updates: { count: number; plugins: UpdateWave[] };
	/** This week's new plugins, most downloaded first */
	arrivals: Array<Pick<NewPlugin, 'id' | 'name' | 'description' | 'date' | 'downloads'>>;
	/** By recorded total */
	allTime: Array<{ id: string; name: string; downloads: number }>;
	inUse: InUse;
}
