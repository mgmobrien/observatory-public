import { error, isHttpError, redirect } from '@sveltejs/kit';
import type { NumbersFile } from '$lib/answer-numbers';
import type { AwardMonthPageData, AwardPageData } from '$lib/awards';
import type { BlockedFacts } from '$lib/blocked-plugins';
import type { ChangesPageData } from '$lib/changes';
import type { DirectoryPage } from '$lib/directory-page';
import type { SkyData } from '$lib/downloads/sky';
import type { FollowingData } from '$lib/following';
import type { MakerPageData, MakersIndex } from '$lib/makers';
import {
	PAGE_DATA_PATH,
	type DepartedSearchEntry,
	type DirectoryPageData,
	type HomePageData,
	type LeadersPageData,
	type NewPageData,
	type PluginPageData,
	type ThisWeekPageData,
	type UpdatesPageData
} from '$lib/page-data';
import type { CategoryLeaders } from '$lib/next-plugins';
import type { BoomPageData } from '$lib/plugin-boom';
import type { ThemePageData, ThemesData } from '$lib/themes';
import type { SubcategoryCard, SubcategoryPageData } from '$lib/subcategory-page';
import type { VaultPageData, VaultsPageData } from '$lib/shared-vaults';
import type { LoadoutCard, LoadoutPageData } from '$lib/visitor-loadouts';
import type { UnlistedPageData } from '$lib/unlisted';
import { nameSlug } from '$lib/plugin-names';
// Written by scripts/generate-page-data.ts, which runs before the build
import dates from '../../../static/observatory/page-data/dates.json';

type Fetch = typeof fetch;

async function loadPageData<T>(fetch: Fetch, path: string, notFound?: string): Promise<T> {
	const response = await fetch(`${PAGE_DATA_PATH}/${path}.json`);
	if (response.status === 404 && notFound) throw error(404, notFound);
	if (!response.ok) throw error(500, `Failed to load page data: ${path}`);
	return response.json();
}

const ofAnotherDay = new WeakSet<Fetch>();

/** For a fetch that reads files as they were on some day, so that they never stand in for today's */
export function neverKept(fetch: Fetch): Fetch {
	ofAnotherDay.add(fetch);
	return fetch;
}

/** Reads a file once per server instance, unless it is one of another day */
function keptOnce<T>(load: (fetch: Fetch) => Promise<T>): (fetch: Fetch) => Promise<T> {
	let kept: Promise<T> | undefined;
	return (fetch) => {
		if (ofAnotherDay.has(fetch)) return load(fetch);
		kept ??= load(fetch).catch((err) => {
			kept = undefined;
			throw err;
		});
		return kept;
	};
}

export function loadPlugin(fetch: Fetch, id: string): Promise<PluginPageData> {
	return loadPageData(fetch, `plugins/${encodeURIComponent(id)}`, `Plugin not found: ${id}`);
}

/** null when nobody wrote about any version */
export async function loadChanges(fetch: Fetch, id: string): Promise<ChangesPageData | null> {
	return loadPageData<ChangesPageData>(
		fetch,
		`changes/${encodeURIComponent(id)}`,
		`No release notes: ${id}`
	).catch((err) => {
		if (isHttpError(err, 404)) return null;
		throw err;
	});
}

export function loadHome(fetch: Fetch): Promise<HomePageData> {
	return loadPageData(fetch, 'home');
}

export function loadThisWeek(fetch: Fetch): Promise<ThisWeekPageData> {
	return loadPageData(fetch, 'this-week');
}

export function loadNew(fetch: Fetch): Promise<NewPageData> {
	return loadPageData(fetch, 'new');
}

/** What lies behind the growth in plugins */
export function loadBoom(fetch: Fetch): Promise<BoomPageData> {
	return loadPageData(fetch, 'boom');
}

/** The themes in the chart on /themes, or every theme */
export function loadThemes(fetch: Fetch, which: 'themes' | 'all-themes'): Promise<ThemesData> {
	return loadPageData(fetch, which);
}

export function loadTheme(fetch: Fetch, id: string): Promise<ThemePageData> {
	return loadPageData(fetch, `themes/${encodeURIComponent(id)}`, `Theme not found: ${id}`);
}

export function loadUpdates(fetch: Fetch): Promise<UpdatesPageData> {
	return loadPageData(fetch, 'updates');
}

/** The most downloaded of all plugins in each period */
export function loadLeaders(fetch: Fetch): Promise<LeadersPageData> {
	return loadPageData(fetch, 'leaders');
}

/** The picture of every plugin */
export function loadSky(fetch: Fetch): Promise<SkyData> {
	return loadPageData(fetch, 'sky');
}

/** A few popular plugins, shown until someone picks their own */
export function loadFollowingExample(fetch: Fetch): Promise<FollowingData> {
	return loadPageData(fetch, 'following-example');
}

/**
 * The days downloads were counted on, which every plugin page needs. It is part of the build and
 * not fetched like the rest: that was one more request for each plugin page a crawler opened. Kept
 * from a fetch, it could also stay a day behind the plugins' own files.
 */
export function loadDates(): string[] {
	return dates;
}

/** `kind` is the page itself, or the full table that it loads on demand */
export function loadCategory<T>(
	fetch: Fetch,
	kind: 'categories' | 'category-plugins',
	id: string
): Promise<T> {
	return loadPageData(fetch, `${kind}/${encodeURIComponent(id)}`, `Category not found: ${id}`);
}

export function loadSubcategory(fetch: Fetch, id: string): Promise<SubcategoryPageData> {
	return loadPageData(
		fetch,
		`subcategories/${encodeURIComponent(id)}`,
		`Subcategory not found: ${id}`
	);
}

/** Every subcategory that has a page, with the numbers its card shows */
export function loadSubcategories(
	fetch: Fetch
): Promise<Array<SubcategoryCard & { category: string }>> {
	return loadPageData(fetch, 'subcategories');
}

/** Every month with awards, newest first */
export function loadAwardMonths(fetch: Fetch): Promise<string[]> {
	return loadPageData(fetch, 'awards');
}

export function loadAwardMonth(fetch: Fetch, month: string): Promise<AwardMonthPageData> {
	return loadPageData(fetch, `awards/${encodeURIComponent(month)}`, `No awards for ${month}`);
}

export function loadAward(fetch: Fetch, month: string, field: string): Promise<AwardPageData> {
	return loadPageData(
		fetch,
		`awards/${encodeURIComponent(month)}/${encodeURIComponent(field)}`,
		`No award for ${field} in ${month}`
	);
}

export function loadCategories<T>(fetch: Fetch): Promise<T> {
	return loadPageData(fetch, 'categories');
}

/** /plugins as it opens, without the whole directory */
export function loadDirectoryOpening(fetch: Fetch): Promise<DirectoryPage> {
	return loadPageData(fetch, 'directory-opening');
}

/**
 * Every plugin, for searching and sorting. The file is several MB, so it is parsed once per
 * server instance. Data only changes with a deployment, which starts new instances.
 */
export const loadDirectory = keptOnce((fetch) => loadPageData<DirectoryPageData>(fetch, 'directory'));

/** Plugins no longer in Obsidian's list, most downloaded first. Kept like the directory. */
export const loadDeparted = keptOnce((fetch) => loadPageData<DepartedSearchEntry[]>(fetch, 'departed'));

/** The most downloaded plugins of each category, by its id. Kept like the directory. */
export const loadCategoryLeaders = keptOnce((fetch) =>
	loadPageData<Record<string, CategoryLeaders>>(fetch, 'category-leaders')
);

/** Facts about the plugins that only get a notice, by id. Kept like the directory. */
export const loadBlocked = keptOnce(async (fetch): Promise<Record<string, BlockedFacts>> => {
	const response = await fetch('/observatory/blocked-plugins.json');
	if (!response.ok) throw error(500, 'Failed to load blocked plugins');
	return (await response.json()).plugins;
});

let pluginNames: Promise<Record<string, string>> | undefined;

/**
 * For an address that matches no plugin id: redirects when it is a plugin's name, and is a 404
 * otherwise. Temporary, because a new plugin may take the name as its id and get the address.
 */
export async function redirectNameOr404(
	fetch: Fetch,
	requested: string,
	extension: '' | '.md' | '/changes',
	search: string
): Promise<never> {
	pluginNames ??= loadPageData<Record<string, string>>(fetch, 'plugin-names').catch((err) => {
		pluginNames = undefined;
		throw err;
	});
	const names = await pluginNames;
	const slug = nameSlug(requested);
	const id = Object.hasOwn(names, slug) ? names[slug] : undefined;
	if (id && id !== requested) {
		redirect(307, `/plugins/${encodeURIComponent(id)}${extension}${search}`);
	}
	throw error(404, `Plugin not found: ${requested}`);
}

/** What our pages show, in sentences, for the Observatory agent. Kept like the directory. */
export const loadNumbers = keptOnce((fetch) => loadPageData<NumbersFile>(fetch, 'answer-numbers'));

/** Plugins that aren't in Obsidian's store, most stars first. Kept like the directory. */
export const loadUnlisted = keptOnce((fetch) => loadPageData<UnlistedPageData>(fetch, 'unlisted'));

/** Everyone with a page under /makers, most downloaded this week first. Kept like the directory. */
export const loadMakers = keptOnce((fetch) => loadPageData<MakersIndex>(fetch, 'makers'));

/**
 * One maker's page data. The address is the GitHub login in lowercase, so other spellings redirect
 * to it, and so does a name that only one maker has.
 */
export async function loadMaker(
	fetch: Fetch,
	requested: string,
	extension: '' | '.md' = ''
): Promise<MakerPageData> {
	const login = requested.toLowerCase();
	const response = await fetch(`${PAGE_DATA_PATH}/makers/${encodeURIComponent(login)}.json`);
	if (response.ok) {
		if (login !== requested) redirect(308, `/makers/${encodeURIComponent(login)}${extension}`);
		return response.json();
	}
	if (response.status !== 404) throw error(500, `Failed to load page data: makers/${login}`);
	const moved = await loadPageData<Record<string, string>>(fetch, 'makers-moved');
	if (Object.hasOwn(moved, login)) redirect(307, `${moved[login]}${extension}`);
	const names = await loadPageData<Record<string, string>>(fetch, 'maker-names');
	const slug = nameSlug(requested);
	if (Object.hasOwn(names, slug)) redirect(307, `/makers/${names[slug]}${extension}`);
	throw error(404, `Maker not found: ${requested}`);
}

/** What visitors sent, newest first */
export const loadLoadouts = keptOnce((fetch) => loadPageData<LoadoutCard[]>(fetch, 'loadouts'));

export function loadLoadout(fetch: Fetch, login: string): Promise<LoadoutPageData> {
	return loadPageData(fetch, `loadouts/${login.toLowerCase()}`, `Loadout not found: ${login}`);
}

export const loadVaults = keptOnce((fetch) => loadPageData<VaultsPageData>(fetch, 'shared-vaults'));

export function loadVault(fetch: Fetch, id: string): Promise<VaultPageData> {
	return loadPageData(fetch, `vaults/${id}`, `Vault not found: ${id}`);
}
