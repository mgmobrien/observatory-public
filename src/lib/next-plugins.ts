/**
 * Everything on a plugin's page that leads to other plugins: similar ones, ones that go with it,
 * its place in its category, and what is rising or new there.
 *
 * Runs when the page data is generated. Imports here are relative because that is outside Vite.
 */
import type { Tiled } from './page-data';
import type { PluginProfile } from './plugin-profile';
import { findSimilar, type Described } from './similar';
import type { OwnTwoByTwo } from './two-by-two';

export interface NextPlugin {
	id: string;
	name: string;
	description: string;
	/** Downloads this week, or null when it was not counted */
	week: number | null;
	/** On the week before, over the days counted in both. 0.1 is 10% more. null when unknown. */
	change: number | null;
	/** Downloads in each of the last weeks, newest last, up to `NEXT_WEEKS` */
	weeks: Array<number | null>;
}

/** A plugin that can go on the chart that compares plugins */
export interface ComparedPlugin extends NextPlugin {
	/** Its place among all listed plugins by downloads in each of `weeks` */
	places: Array<number | null>;
	/** Ids of every category it is in */
	categories: string[];
}

/** One plugin in one of the time ranges of the chart that compares plugins. Newest last. */
export interface Track {
	values: Array<number | null>;
	places: Array<number | null>;
}
/**
 * The ranges that a page only loads when someone asks for them: 30 days, each with the average of
 * the seven days up to it, and every full week since the first count
 */
export type LongTracks = Record<'month' | 'all', Track>;
/** What /plugins/[id]/compared.json answers */
export interface LongPlugin {
	plugin: ComparedPlugin;
	tracks: LongTracks;
}
export type LongTotals = Record<'month' | 'all', number[]>;

/** The most downloaded plugins of a category, to compare any plugin in it with */
export interface CategoryLeaders {
	/** Most downloaded this week first */
	plugins: ComparedPlugin[];
	/** Downloads of all plugins in the category in each of the last `NEXT_WEEKS` weeks */
	totals: number[];
	/** The same for the ranges in `LongTracks` */
	longTotals: LongTotals;
}

export interface MapDot {
	id: string;
	name: string;
	week: number;
	/** Day its latest version was first counted */
	version: string;
}

export interface FoundTogether {
	/** Public vaults that list this plugin, and all public vaults with a list of plugins */
	vaults: number;
	of: number;
	plugins: Array<{
		id: string;
		name: string;
		/** Vaults that list both */
		both: number;
		/** Share of this plugin's vaults, and of all vaults, that list the other one */
		share: number;
		usual: number;
	}>;
}

export interface MakerTile {
	id: string;
	name: string;
	/** Downloads this week */
	value: number;
	change: number | null;
}

/** Other plugins from the GitHub account that owns this one. See src/lib/makers.ts. */
export interface SameMaker {
	login: string;
	name: string;
	/** All of its listed plugins */
	count: number;
	/** Set when there are too few for a treemap */
	plugins: NextPlugin[];
	tiles?: Array<MakerTile & Tiled>;
}

export interface NextPlugins {
	/** Missing when the maker has no other plugin to go to */
	maker?: SameMaker;
	/** The plugin itself. Missing when it is no longer counted. */
	self?: ComparedPlugin;
	/** Closest first */
	similar: ComparedPlugin[];
	/** Whether one of the four closest shares the category. If none does, the matches may be loose. */
	close: boolean;
	together?: FoundTogether;
	/** Plugins whose own description names this one */
	namedBy: NextPlugin[];
	/** Plugins that this one's description names */
	names: NextPlugin[];
	/** Plugins in the same category: the most downloaded, the similar ones, and some of every size */
	map: MapDot[];
	/** The plugins that compete with this one on two scales, when it is one of those scored */
	twoByTwo?: OwnTwoByTwo;
	rising: NextPlugin[];
	/** First counted in the last `NEW_DAYS` days */
	arrivals: Array<NextPlugin & { since: string }>;
}

export interface Candidate extends NextPlugin {
	category?: string;
	/** Further categories, after the main one */
	alsoIn?: string[];
	tags?: string[];
	/** Day of the first count */
	since: string;
	version: string | null;
	/** What `LongTracks` holds, without the places */
	long?: Record<'month' | 'all', Array<number | null>>;
	/** Our own account of the plugin, where there is one. It only decides what is similar. */
	profile?: Pick<PluginProfile, 'description' | 'uses' | 'searches' | 'related'>;
}

/** What a plugin is matched on: our own words where we have them, and otherwise the maker's */
const described = ({ id, name, description, tags, category, week, profile }: Candidate): Described => ({
	id,
	name,
	description: profile?.description ?? description,
	tags,
	uses: profile?.uses,
	searches: profile?.searches,
	category,
	week: week ?? 0
});

/** Pairs in which one maker names the other plugin: as an alternative, or as something it works with */
export function relatedPairs(plugins: Candidate[]): { alternatives: PairCheck; together: PairCheck } {
	const idOf = new Map<string, string | null>();
	for (const { id, name } of plugins) {
		const key = name.toLowerCase();
		// A name that two plugins share could mean either
		idOf.set(key, idOf.has(key) ? null : id);
	}
	const pairs = { alternatives: new Set<string>(), together: new Set<string>() };
	for (const { id, profile } of plugins) {
		for (const { name, relation, isApp } of profile?.related ?? []) {
			if (isApp) continue;
			const other = idOf.get(name.toLowerCase());
			if (other && other !== id) pairs[relation === 'alternative' ? 'alternatives' : 'together'].add(`${id}|${other}`);
		}
	}
	const check = (set: Set<string>) => (a: string, b: string) => set.has(`${a}|${b}`) || set.has(`${b}|${a}`);
	return { alternatives: check(pairs.alternatives), together: check(pairs.together) };
}
type PairCheck = (a: string, b: string) => boolean;

/** src/lib/data/plugin-pairs.json. See docs/charts.md for where the numbers come from. */
export interface PluginPairs {
	collected: string;
	/** Public vaults with a list of plugins */
	vaults: number;
	/** Vaults that list each plugin */
	alone: Record<string, number>;
	/** Vaults that list both, by "id|id" */
	together: Record<string, number>;
}

export const NEXT_WEEKS = 26;
export const MONTH_DAYS = 30;
export const NEW_DAYS = 30;
const SIMILAR_COUNT = 8;
/** One more than a chart shows, because the plugin on the page is often a leader itself */
const LEADER_COUNT = 5;
const GOES_WITH_COUNT = 4;
const TOGETHER_COUNT = 8;
const MOVING_COUNT = 3;
const MAP_LEADERS = 22;
const MAP_NEIGHBORS = 2;
/** Plugins of every size below the leaders, so that the map isn't two rows of dots */
const MAP_SPREAD = 14;
const DESCRIPTION_LENGTH = 110;

/** With fewer plugins than this, a treemap would be a few huge tiles */
const MIN_TILES = 5;
const MAX_TILES = 16;

/** Fewer shared vaults than this could be chance, and GitHub's totals are estimates */
const MIN_VAULTS = 30;
/** How many times more often than usual two plugins have to be found together */
const MIN_LIFT = 1.3;

/** Small plugins double from one week to the next by chance */
const RISING_MIN_WEEK = 100;
const RISING_MIN_CHANGE = 0.15;

/**
 * Names that nearly always mean the plugin when a description uses them. Other names only count
 * when "plugin" follows, because "Calendar" and "Tasks" are ordinary words too.
 */
const CLEAR_NAMES = new Set([
	'dataview',
	'datacore',
	'templater-obsidian',
	'obsidian-excalidraw-plugin',
	'tasknotes',
	'realclaudian',
	'quickadd',
	'obsidian-style-settings',
	'obsidian-meta-bind-plugin',
	'smart-connections',
	'obsidian-advanced-uri',
	'obsidian-local-rest-api',
	'omnisearch',
	'periodic-notes',
	'obsidian-full-calendar',
	'obsidian-5e-statblocks',
	'initiative-tracker',
	'atlas-vtt'
]);

/** Plugins that come with Obsidian, which share a name with community plugins */
const BUILT_IN = new Set(
	'audio recorder,backlinks,bases,bookmarks,canvas,command palette,daily note,daily notes,file recovery,files,footnotes,graph,graph view,note composer,obsidian,outgoing links,outline,page preview,properties,publish,quick switcher,random note,search,slash commands,slides,sync,tags,templates,unique note creator,web viewer,word count,workspaces'.split(
		','
	)
);

/** Said just before a name when the plugin is an alternative to it rather than a companion */
const NOT_WITH =
	/\b(without|no|not|instead of|than|alternative to|alternatives to|replace|replaces|replacement for|inspired by|based on|fork of|unlike|like|similar to|from|need|needing|require|requires no|successor to|or)\s+(the\s+|obsidian\s+|a\s+|an\s+)*$/i;
const NEEDS = /\brequires?\s+(the\s+)?$/i;

/** Ids of the plugins that a description says this one works with */
export function namedPlugins(
	description: string,
	/** Ids by name. Where several plugins share a name, the most downloaded one. */
	byName: Map<string, string>
): string[] {
	const found = new Set<string>();
	for (const match of description.matchAll(/[A-Z][\p{L}\p{N}]*(?:[ -][A-Z0-9][\p{L}\p{N}]*)*/gu)) {
		const parts = match[0].split(' ');
		// "Works With Dataview" holds the name at its end, and "Dataview JS" at its start
		for (let from = 0; from < parts.length; from++) {
			for (let to = parts.length; to > from; to--) {
				const name = parts.slice(from, to).join(' ');
				const id = byName.get(name);
				if (!id || BUILT_IN.has(name.toLowerCase())) continue;
				const start = match.index + parts.slice(0, from).join(' ').length + (from ? 1 : 0);
				const before = description.slice(0, start);
				const after = description.slice(start + name.length);
				if (!CLEAR_NAMES.has(id) && !/^ (community )?plugin\b/.test(after)) continue;
				if (NOT_WITH.test(before) && !NEEDS.test(before)) continue;
				found.add(id);
			}
		}
	}
	return [...found];
}

export function foundTogether(
	id: string,
	pairs: PluginPairs,
	nameOf: (id: string) => string | undefined
): FoundTogether | undefined {
	const vaults = pairs.alone[id];
	if (!vaults) return undefined;
	const plugins = Object.entries(pairs.together)
		.flatMap(([pair, both]) => {
			const ids = pair.split('|');
			if (!ids.includes(id) || both < MIN_VAULTS) return [];
			const other = ids[0] === id ? ids[1] : ids[0];
			const name = nameOf(other);
			const share = both / vaults;
			const usual = pairs.alone[other] / pairs.vaults;
			if (!name || share > 1 || share / usual < MIN_LIFT) return [];
			return [{ id: other, name, both, share, usual }];
		})
		.sort((a, b) => b.share / b.usual - a.share / a.usual)
		.slice(0, TOGETHER_COUNT)
		.sort((a, b) => b.share - a.share);
	return plugins.length >= 3 ? { vaults, of: pairs.vaults, plugins } : undefined;
}

const byWeek = (a: { week: number | null }, b: { week: number | null }) =>
	(b.week ?? 0) - (a.week ?? 0);

export function shorten(text: string, length = DESCRIPTION_LENGTH): string {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (clean.length <= length) return clean;
	const cut = clean.slice(0, length);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), length - 20)).replace(/[\s,;:.–-]+$/, '')}…`;
}

/** The part of a description that names a plugin, when the start of it doesn't */
export function excerpt(text: string, name: string): string {
	const at = text.indexOf(name);
	if (at + name.length <= DESCRIPTION_LENGTH - 10) return shorten(text);
	const sentence = Math.max(...['. ', '! ', '? '].map((end) => text.lastIndexOf(end, at) + 2));
	if (sentence > 1 && at + name.length - sentence <= DESCRIPTION_LENGTH - 10)
		return shorten(text.slice(sentence));
	const from = text.indexOf(' ', Math.max(0, at - DESCRIPTION_LENGTH / 2)) + 1;
	return `…${shorten(text.slice(from))}`;
}

const show = ({ id, name, description, week, change, weeks }: NextPlugin): NextPlugin => ({
	id,
	name,
	description: shorten(description),
	week,
	change,
	weeks
});

const categoriesOf = ({ category, alsoIn = [] }: Candidate) =>
	category ? [category, ...alsoIn] : [];

type Values = Array<number | null>;

/** Lists end on the same day, so they are read from the end. 0 is the newest. */
const ago = (values: Values, steps: number) => values[values.length - 1 - steps] ?? null;

/** Each plugin's place among all of them at every step. Equal plugins share a place. */
export function placesOverTime(lists: Map<string, Values>): Map<string, Values> {
	const places = new Map([...lists].map(([id, values]) => [id, values.map((): number | null => null)]));
	const length = Math.max(0, ...[...lists.values()].map((values) => values.length));
	for (let steps = 0; steps < length; steps++) {
		const counted: Array<{ id: string; value: number }> = [];
		for (const [id, values] of lists) {
			const value = ago(values, steps);
			if (value !== null) counted.push({ id, value });
		}
		counted.sort((a, b) => b.value - a.value);
		let place = 0;
		counted.forEach(({ id, value }, i) => {
			if (value !== counted[i - 1]?.value) place = i + 1;
			const own = places.get(id)!;
			own[own.length - 1 - steps] = place;
		});
	}
	return places;
}

export const weeklyPlaces = (plugins: Array<Pick<Candidate, 'id' | 'weeks'>>) =>
	placesOverTime(new Map(plugins.map(({ id, weeks }) => [id, weeks])));

const sums = (lists: Values[], length: number) =>
	Array.from({ length }, (_, i) =>
		lists.reduce((sum, values) => sum + (ago(values, length - 1 - i) ?? 0), 0)
	);

export const compared = (
	plugin: Candidate,
	places: Map<string, Array<number | null>>
): ComparedPlugin => ({
	...show(plugin),
	places: places.get(plugin.id) ?? [],
	categories: categoriesOf(plugin)
});

/** By category id */
export function categoryLeaders(
	listed: Candidate[],
	places: Map<string, Array<number | null>>
): Record<string, CategoryLeaders> {
	const members = new Map<string, Candidate[]>();
	for (const plugin of [...listed].sort(byWeek)) {
		for (const id of categoriesOf(plugin)) members.set(id, [...(members.get(id) ?? []), plugin]);
	}
	return Object.fromEntries(
		[...members].map(([id, plugins]) => [
			id,
			{
				plugins: plugins
					.filter(({ week }) => week)
					.slice(0, LEADER_COUNT)
					.map((plugin) => compared(plugin, places)),
				totals: sums(plugins.map(({ weeks }) => weeks), NEXT_WEEKS),
				longTotals: {
					month: sums(plugins.map(({ long }) => long?.month ?? []), MONTH_DAYS),
					all: sums(
						plugins.map(({ long }) => long?.all ?? []),
						Math.max(0, ...plugins.map(({ long }) => long?.all.length ?? 0))
					)
				}
			}
		])
	);
}

/** Ids of plugins whose downloads this week lie at even steps on a scale that multiplies */
function ofEverySize(sorted: Candidate[]): Set<string> {
	const rest = sorted.filter(({ week, version }) => week && version).slice(MAP_LEADERS);
	if (!rest.length) return new Set();
	const top = Math.log(rest[0].week!);
	return new Set(
		Array.from({ length: MAP_SPREAD }, (_, i) => {
			const goal = Math.exp(top * (1 - (i + 0.5) / MAP_SPREAD));
			return (rest.find(({ week }) => week! <= goal) ?? rest[rest.length - 1]).id;
		})
	);
}

/**
 * `subjects` are the plugins that have a page, and `listed` the ones a page may lead to: those
 * that are still in Obsidian's list.
 */
export function prepareNextPlugins(
	subjects: Candidate[],
	listed: Candidate[],
	pairs: PluginPairs,
	dataDate: string,
	places = weeklyPlaces(listed),
	/** The subjects to return. The others only count as plugins that these can lead to or be named by. */
	wanted = subjects
): Map<string, NextPlugins> {
	const byId = new Map(listed.map((plugin) => [plugin.id, plugin]));
	const byName = new Map(
		[...listed].sort((a, b) => (a.week ?? 0) - (b.week ?? 0)).map(({ id, name }) => [name, id])
	);

	const related = relatedPairs(subjects);
	// An alternative belongs among the similar plugins, even when a description names it
	const names = new Map(
		subjects.map(({ id, description }) => [
			id,
			namedPlugins(description, byName).filter(
				(other) => other !== id && !related.alternatives(id, other)
			)
		])
	);
	const namedBy = new Map<string, Candidate[]>();
	for (const plugin of listed) {
		for (const id of names.get(plugin.id) ?? [])
			namedBy.set(id, [...(namedBy.get(id) ?? []), plugin]);
	}

	const inCategory = new Map<string, Candidate[]>();
	for (const plugin of [...listed].sort(byWeek)) {
		if (!plugin.category) continue;
		inCategory.set(plugin.category, [...(inCategory.get(plugin.category) ?? []), plugin]);
	}
	const newFrom = new Date(Date.parse(dataDate) - NEW_DAYS * 86_400_000).toISOString().slice(0, 10);
	const moving = new Map(
		[...inCategory].map(([category, plugins]) => [
			category,
			{
				rising: plugins
					.filter(
						(plugin) =>
							(plugin.week ?? 0) >= RISING_MIN_WEEK &&
							(plugin.change ?? 0) >= RISING_MIN_CHANGE &&
							plugin.since < newFrom
					)
					.sort((a, b) => b.change! - a.change!)
					.slice(0, MOVING_COUNT + 1),
				arrivals: plugins.filter(({ since }) => since >= newFrom).slice(0, MOVING_COUNT + 1)
			}
		])
	);

	const spread = new Map(
		[...inCategory].map(([category, plugins]) => [category, ofEverySize(plugins)])
	);

	const similar = findSimilar(
		wanted.map(described),
		listed.map(described),
		SIMILAR_COUNT,
		(id, other) =>
			!!names.get(id)?.includes(other) ||
			!!names.get(other)?.includes(id) ||
			// Some makers name an alternative that also works alongside theirs
			(related.together(id, other) && !related.alternatives(id, other)),
		related.alternatives
	);

	return new Map(
		wanted.map((plugin): [string, NextPlugins] => {
			const { id, category = '' } = plugin;
			const neighbors = (inCategory.get(category) ?? []).filter(
				(other) => (other.week ?? 0) > 0 && other.version
			);
			const at = neighbors.findIndex((other) => other.id === id);
			const alike = similar.get(id)!;
			const onMap = neighbors.filter(
				(other, i) =>
					i < MAP_LEADERS ||
					(at >= 0 && Math.abs(i - at) <= MAP_NEIGHBORS) ||
					alike.includes(other.id) ||
					spread.get(category)!.has(other.id)
			);
			const others = (plugins: Candidate[] = [], count: number) =>
				plugins.filter((other) => other.id !== id).slice(0, count);
			const now = moving.get(category);
			return [
				id,
				{
					self: byId.get(id)?.weeks.length ? compared(byId.get(id)!, places) : undefined,
					similar: alike.map((other) => compared(byId.get(other)!, places)),
					close: alike
						.slice(0, 4)
						.some((other) => byId.get(other)!.category === plugin.category),
					together: foundTogether(id, pairs, (other) => byId.get(other)?.name),
					namedBy: others([...(namedBy.get(id) ?? [])].sort(byWeek), GOES_WITH_COUNT).map(
						(other) => ({ ...show(other), description: excerpt(other.description, plugin.name) })
					),
					names: names
						.get(id)!
						.map((other) => show(byId.get(other)!))
						.sort(byWeek),
					map: onMap.map(({ id, name, week, version }) => ({
						id,
						name,
						week: week!,
						version: version!
					})),
					rising: others(now?.rising, MOVING_COUNT).map(show),
					arrivals: others(now?.arrivals, MOVING_COUNT).map((other) => ({
						...show(other),
						since: other.since
					}))
				}
			];
		})
	);
}

/** What a page shows of the maker's other plugins: tiles, or a short list. `plugins` are all of them. */
export function sameMaker(
	id: string,
	plugins: Candidate[]
): { plugins: NextPlugin[]; tiles?: Array<MakerTile & { noteLength: number; keep: boolean }> } | null {
	const sorted = [...plugins].sort(byWeek);
	const others = sorted.filter((plugin) => plugin.id !== id);
	if (!others.length) return null;
	const counted = sorted.filter(({ week }) => week);
	if (counted.length < MIN_TILES) return { plugins: others.slice(0, MOVING_COUNT).map(show) };
	return {
		plugins: [],
		tiles: counted
			.filter((plugin, i) => i < MAX_TILES || plugin.id === id)
			.map(({ id: other, name, week, change }) => ({
				id: other,
				name,
				value: week!,
				change,
				noteLength: week!.toLocaleString('en-US').length,
				keep: other === id
			}))
	};
}
