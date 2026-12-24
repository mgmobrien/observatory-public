import jobList from '$lib/data/jobs/jobs.json';
import type { DirectoryPlugin } from '$lib/page-data';
import type { SearchMatches } from '$lib/search';
import { normalize, searchWords, stem } from '$lib/search/words';

/** Something people want to do in Obsidian, and the plugins that do it */
interface Job {
	id: string;
	/** Its name first, then other ways people say it */
	texts: string[];
	/** Best fit first, except for broad jobs, where the order means nothing */
	plugins: string[];
	broad?: boolean;
	/** Obsidian does it by itself */
	builtIn?: boolean;
}

export interface JobMatch extends Job {
	/** How well it fits the search, from 0 to 1 */
	fit: number;
}

const MIN_FIT = 0.75;

/** The same words as the job's, give or take rounding */
const EXACT_FIT = 0.999;

/** The order of plugins for exactly that job is checked, so it counts for more than word matches */
const EXACT_WEIGHT = 3;

const MAX_JOBS = 3;

/** Of a broad job's many plugins, only the most downloaded count */
const BROAD_LIMIT = 10;

/** Of the plugins found by their own words, the ones that compete with those found by a job */
const OWN_LIMIT = 30;

/** Softens the lead of a first place, so that a plugin in both lists beats one that tops a list */
const PLACE = 4;

const jobs = jobList as Job[];
const texts = jobs.flatMap((job) =>
	job.texts.map((text) => ({ job, words: new Set(searchWords(text).map(stem)) }))
);
const frequency = new Map<string, number>();
for (const { words } of texts) {
	for (const word of words) frequency.set(word, (frequency.get(word) ?? 0) + 1);
}

/** A rare word says more about what someone wants than a common one */
function weigh(words: Iterable<string>) {
	let sum = 0;
	for (const word of words) sum += Math.log(1 + texts.length / (1 + (frequency.get(word) ?? 0)));
	return sum;
}
const weights = texts.map(({ words }) => weigh(words));

/** The jobs a search describes, best first. One word is too little to tell what someone wants. */
export function findJobs(query: string): JobMatch[] {
	const words = [...new Set(searchWords(query).map(stem))];
	if (words.length < 2) return [];
	const total = weigh(words);
	const found = new Map<Job, number>();
	texts.forEach(({ job, words: jobWords }, i) => {
		const shared = weigh(words.filter((word) => jobWords.has(word)));
		// Words the job lacks and words it adds both make it a different job
		const fit = (shared / total + shared / weights[i]) / 2;
		if (fit >= MIN_FIT && fit > (found.get(job) ?? 0)) found.set(job, fit);
	});
	const best = [...found].map(([job, fit]) => ({ ...job, fit })).sort((a, b) => b.fit - a.fit);
	// When someone uses a job's very words, jobs that add something are not what they asked for
	const exact = best.filter(({ fit }) => fit >= EXACT_FIT);
	return (exact.length ? exact : best).slice(0, MAX_JOBS);
}

/** The words of a name or search, in one order, without "plugin" and "obsidian" */
const wordKey = (text: string) => searchWords(text).map(stem).sort().join(' ');

/** Moves plugins that do the job someone describes up, whatever words they use themselves */
export function addJobMatches<T extends DirectoryPlugin>(
	query: string,
	matches: SearchMatches<T>,
	plugins: T[]
): SearchMatches<T> {
	const phrase = normalize(query).replaceAll(' ', '');
	const first = matches.plugins[0];
	// Someone who types a plugin's name wants that plugin, also as "folder notes plugin"
	if (
		first &&
		(normalize(first.name).replaceAll(' ', '').startsWith(phrase) ||
			wordKey(first.name) === wordKey(query))
	) {
		return matches;
	}

	const found = findJobs(query);
	if (!found.length) return matches;

	const byId = new Map(plugins.map((plugin) => [plugin.id, plugin]));
	const scores = new Map<T, number>();
	const add = (plugin: T, score: number) => scores.set(plugin, (scores.get(plugin) ?? 0) + score);
	const isWhole = matches.kind === 'all' || matches.kind === 'spelling';
	matches.plugins
		.slice(0, OWN_LIMIT)
		.forEach((plugin, place) => add(plugin, (isWhole ? 1 : 0.6) / (PLACE + place)));
	for (const job of found) {
		let doers = job.plugins.flatMap((id) => byId.get(id) ?? []);
		if (job.broad) {
			doers = doers.sort((a, b) => b.downloads - a.downloads).slice(0, BROAD_LIMIT);
		}
		const weight = job.fit >= EXACT_FIT && !job.broad ? EXACT_WEIGHT : job.fit;
		doers.forEach((plugin, place) => add(plugin, weight / (PLACE + place)));
	}
	if (!scores.size) return matches;

	const ranked = [...scores].sort((a, b) => b[1] - a[1]).map(([plugin]) => plugin);
	const others = isWhole ? matches.plugins.filter((plugin) => !scores.has(plugin)) : [];
	return {
		kind: isWhole ? matches.kind : 'all',
		plugins: [...ranked, ...others],
		sure: matches.sure && ranked[0] === first
	};
}
