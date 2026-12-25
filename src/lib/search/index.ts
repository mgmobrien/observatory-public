import type { DirectoryPlugin } from '$lib/page-data';
import { isOnlyFiller, normalize, searchWords, stem } from './words';

/**
 * - `all`: every result matches every word
 * - `spelling`: as `all`, but at least one word also matched a similar spelling
 * - `some`: nothing matches every word, so these match most of them
 * - `weak`: the words are only found inside other words, as "hell" is in "hello"
 * - `none`: no results
 */
export type MatchKind = 'all' | 'spelling' | 'some' | 'weak' | 'none';

export interface SearchMatches<T> {
	kind: MatchKind;
	/** Best first */
	plugins: T[];
	/** Whether the first plugin is surely the one meant, so that Enter may open it */
	sure: boolean;
}

/** How much a word counts, by where it appears */
const FIELDS = [
	{ weight: 8, text: (p: DirectoryPlugin) => p.name },
	{ weight: 5, text: (p: DirectoryPlugin) => `${p.author} ${p.listedAuthor ?? ''}` },
	{ weight: 2, text: (p: DirectoryPlugin) => `${p.categoryName} ${(p.tags ?? []).join(' ')}` },
	{ weight: 2, text: (p: DirectoryPlugin) => p.description }
];

/** Only names and authors are used to correct spelling: descriptions hold misspellings too */
const SPELLING_FIELDS = 2;

/**
 * A few plugins contain "calender" too, so a word is also read as a similar one when this many
 * plugins at most contain it, and the similar one is this many times as common.
 */
const RARE = 5;
const MUCH_MORE_COMMON = 20;

/** Limits how much work one search can cause */
const MAX_WORDS = 12;

/** Weak matches are mostly noise, so only the best few are shown */
const WEAK_LIMIT = 3;

/** Closeness of a whole word, whatever its ending, and of the start of one */
const WHOLE = 0.9;
const START = 0.6;

/** How much a similar spelling counts, next to the word itself */
const SIMILAR = 0.8;

/** A shorter misspelt word has too many similar ones to be sure which was meant */
const MIN_SURE_CORRECTION = 5;

/** Letters added, dropped, changed or swapped to turn one word into the other, up to a limit */
function distance(a: string, b: string, limit: number): number {
	if (Math.abs(a.length - b.length) > limit) return limit + 1;
	let beforePrevious: number[] = [];
	let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(
				previous[j] + 1,
				row[j - 1] + 1,
				previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
			);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
				row[j] = Math.min(row[j], beforePrevious[j - 2] + 1);
			}
		}
		if (Math.min(...row) > limit) return limit + 1;
		beforePrevious = previous;
		previous = row;
	}
	return previous[b.length];
}

/**
 * "ai" is inside "maintain", so short text must start a word. Languages written without spaces,
 * such as Chinese, have no word starts to go by.
 */
function canBeInsideWord(text: string) {
	return text.length > 3 || /[^\x00-\x7f]/.test(text);
}

/** How well a word in the text answers a word in the search, from 0 to 1 */
function closeness(word: string, wordStem: string, candidate: string, candidateStem: string) {
	if (candidate === word) return 1;
	if (candidateStem === wordStem) return WHOLE;
	if (word.length > 1 && candidate.startsWith(word)) return START;
	if (canBeInsideWord(word) && candidate.includes(word)) return 0.3;
	return 0;
}

interface WordMatch {
	/** By plugin: how much this word adds to its place in the results */
	scores: Map<number, number>;
	/** By plugin: the closeness of the nearest word */
	closest: Map<number, number>;
}

/** Whether the text has the phrase at the start of a word */
function startsAWord(text: string, phrase: string) {
	return ` ${text}`.includes(` ${phrase}`);
}

export function createSearch<T extends DirectoryPlugin>(plugins: T[]) {
	const names = plugins.map((plugin) => normalize(plugin.name));
	const joinedNames = names.map((name) => name.replaceAll(' ', ''));
	const phrases = plugins.map((plugin) =>
		normalize(FIELDS.map((field) => field.text(plugin)).join(' '))
	);
	// Word -> the plugins that contain it, with the weight of the best place it appears
	const vocabulary = new Map<string, { stem: string; plugins: Map<number, number> }>();
	const spellings = new Set<string>();
	plugins.forEach((plugin, index) => {
		FIELDS.forEach((field, position) => {
			for (const word of normalize(field.text(plugin)).split(' ')) {
				if (!word) continue;
				let entry = vocabulary.get(word);
				if (!entry) vocabulary.set(word, (entry = { stem: stem(word), plugins: new Map() }));
				if (field.weight > (entry.plugins.get(index) ?? 0)) entry.plugins.set(index, field.weight);
				if (position < SPELLING_FIELDS) spellings.add(word);
			}
		});
	});

	/** The plugins that answer one word, with a score for each */
	function matchWord(word: string): WordMatch {
		const wordStem = stem(word);
		const scores = new Map<number, number>();
		const closest = new Map<number, number>();
		// Without spaces between words, a word inside other text is still a whole word
		const spaceless = /[^\x00-\x7f]/.test(word);
		for (const [candidate, entry] of vocabulary) {
			const close = closeness(word, wordStem, candidate, entry.stem);
			if (!close) continue;
			for (const [index, weight] of entry.plugins) {
				scores.set(index, Math.max(scores.get(index) ?? 0, weight * close));
				closest.set(index, Math.max(closest.get(index) ?? 0, spaceless ? 1 : close));
			}
		}
		return { scores, closest };
	}

	/** The same for the known words nearest to one that is probably misspelt */
	function matchSimilar(word: string): Map<number, number> {
		const scores = new Map<number, number>();
		if (word.length < 4) return scores;
		let nearest: string[] = [];
		let limit = word.length > 7 ? 2 : 1;
		for (const candidate of spellings) {
			if (candidate.length < 4 || candidate === word) continue;
			const changes = distance(word, candidate, limit);
			if (changes > limit) continue;
			if (changes < limit) nearest = [];
			limit = changes;
			nearest.push(candidate);
		}
		for (const candidate of nearest) {
			for (const [index, weight] of vocabulary.get(candidate)!.plugins) {
				scores.set(index, Math.max(scores.get(index) ?? 0, weight * SIMILAR));
			}
		}
		return scores;
	}

	return function search(query: string): SearchMatches<T> {
		const phrase = normalize(query);
		const words = searchWords(query).slice(0, MAX_WORDS);
		const nothing: SearchMatches<T> = { kind: 'none', plugins: [], sure: false };
		if (!words.length) return nothing;
		const joined = phrase.replaceAll(' ', '');

		function rank(matches: Map<number, number>[], needed: number): number[] {
			const found: Array<{ index: number; matched: number; score: number }> = [];
			// A rare word says more about what someone wants than a common one
			const rarity = matches.map((m) => Math.log(1 + plugins.length / (1 + m.size)));
			for (let index = 0; index < plugins.length; index++) {
				let matched = 0;
				let score = 0;
				matches.forEach((scores, i) => {
					const value = scores.get(index);
					if (value === undefined) return;
					matched++;
					score += value * rarity[i];
				});
				// Finds "data view" in Dataview, and anything the exact phrase appears in
				const joinedMatch = canBeInsideWord(joined) && joinedNames[index].includes(joined);
				if (joinedMatch || (canBeInsideWord(phrase) && phrases[index].includes(phrase)))
					matched = matches.length;
				if (matched < needed) continue;
				if (names[index] === phrase || joinedNames[index] === joined) score += 1000;
				else if (joinedMatch) score += 30;
				// Between similar matches, the more downloaded plugin comes first
				score += 4 * Math.log10(1 + (plugins[index].downloads || 0));
				found.push({ index, matched, score });
			}
			found.sort((a, b) => b.matched - a.matched || b.score - a.score);
			return found.map(({ index }) => index);
		}

		const wordMatches = words.map(matchWord);
		const matches = wordMatches.map(({ scores }) => scores);

		/** Whether a plugin has the words themselves, not only longer words that contain them */
		function isStrong(index: number) {
			if (startsAWord(phrases[index], phrase) || joinedNames[index].includes(joined)) return true;
			if (isOnlyFiller(query)) return false;
			return wordMatches.every(({ closest, scores }, i) => {
				if ((closest.get(index) ?? 0) >= WHOLE) return true;
				// The last of several words may still be half typed, if it starts a word in the name
				const unfinished = i > 0 && i === words.length - 1;
				return unfinished && (scores.get(index) ?? 0) >= FIELDS[0].weight * START;
			});
		}

		/** Whether a plugin's name or author, and not only its description, has every word */
		function isNamed(index: number, matches: Map<number, number>[]) {
			if (startsAWord(names[index], phrase) || joinedNames[index].startsWith(joined)) return true;
			return matches.every(
				(scores) => (scores.get(index) ?? 0) >= FIELDS[SPELLING_FIELDS - 1].weight * SIMILAR
			);
		}

		const answer = (kind: MatchKind, found: number[], sure = false): SearchMatches<T> =>
			found.length ? { kind, plugins: found.map((index) => plugins[index]), sure } : nothing;

		const isCorrected: boolean[] = [];
		const corrected = matches.map((match, i) => {
			if (match.size > RARE) return match;
			const similar = matchSimilar(words[i]);
			if (similar.size < match.size * MUCH_MORE_COMMON) return match;
			isCorrected[i] = similar.size > 0;
			return new Map([...similar, ...match]);
		});

		const exact = rank(matches, words.length);
		const strong = exact.filter(isStrong);
		if (corrected.some((match, i) => match.size > matches[i].size)) {
			const known = new Set(exact);
			const similar = rank(corrected, words.length).filter((index) => !known.has(index));
			if (similar.length) {
				const found = [...exact, ...similar];
				const sure =
					isNamed(found[0], corrected) &&
					words.every((word, i) => !isCorrected[i] || word.length >= MIN_SURE_CORRECTION);
				return answer('spelling', found, sure);
			}
		}
		if (strong.length) {
			const others = new Set(exact);
			strong.forEach((index) => others.delete(index));
			return answer('all', [...strong, ...others], true);
		}
		if (isOnlyFiller(query)) return nothing;

		// One matching word out of two says little, so most of them must match
		const most = Math.floor(words.length / 2) + 1;
		if (most < words.length) {
			const whole = corrected.map((scores, i) =>
				isCorrected[i]
					? scores
					: new Map([...scores].filter(([index]) => wordMatches[i].closest.get(index)! >= WHOLE))
			);
			const some = rank(whole, most);
			if (some.length) return answer('some', some);
		}
		return answer('weak', exact.slice(0, WEAK_LIMIT));
	};
}
