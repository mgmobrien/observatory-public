import type { AnswerUse, SavedSearch } from './index.js';
import { looksPrivate } from './private.js';

/** One search as the AI provider sees it */
export interface SearchToCheck {
	n: number;
	text: string;
	/** The plugin it matched and who makes it, whose names are public */
	knownAs?: string;
}

export interface Verdict {
	checks: Array<{ n: number; private: boolean }>;
	wants: Array<{ need: string; searches: number }>;
}

export interface SearchNotes {
	date: string;
	saved: number;
	deleted: number;
	notFound: number;
	/** How often people and agents did something with the answers of the Observatory agent */
	answers: { given: number; empty: number; pressed: number; askedAgain: number; feedback: number };
	/** What people wanted, in our own words, most common first */
	wants: Verdict['wants'];
	/** Questions to the Observatory agent in the last seven full days */
	asked: { people: number; agents: number };
	/** Messages by day, for all that are kept, so that a week without notes loses none */
	messages: Record<string, number>;
}

/**
 * Splits searches into those to keep and those to delete. A search is only kept if the answer
 * plainly says that it isn't private and never says that it is, so one it forgot is deleted.
 */
export function sortOut(searches: SavedSearch[], { checks, wants }: Verdict, date: string) {
	const isPrivate = new Set(checks.filter((check) => check.private !== false).map(({ n }) => n));
	const isFine = new Set(checks.filter((check) => check.private === false).map(({ n }) => n));
	const isKept = (n: number) => isFine.has(n) && !isPrivate.has(n);
	const kept = searches.filter((_, n) => isKept(n));
	const deleted = searches.filter((_, n) => !isKept(n));

	const answers = kept.flatMap(({ answer }) => answer ?? []);
	const count = (is: (answer: AnswerUse) => boolean) => answers.filter(is).length;
	const notes: Omit<SearchNotes, 'asked' | 'messages'> = {
		date,
		saved: kept.length,
		deleted: deleted.length,
		notFound: kept.filter(({ found }) => !found).length,
		answers: {
			given: count(({ text }) => !!text),
			empty: count(({ text }) => !text),
			pressed: count(({ pressed }) => pressed.length > 0),
			askedAgain: count(({ next }) => next === 'asked'),
			feedback: count(({ next }) => next === 'feedback')
		},
		wants: wants.filter(({ need }) => !looksPrivate(need) && !repeats(need, deleted, kept))
	};
	return { kept, notes };
}

/** Lower case, without accents, with everything but letters and digits turned into spaces */
const normalize = (text: string) =>
	text
		.toLowerCase()
		.replace(/['’]/g, '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.normalize('NFC')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

/**
 * Whether a note holds a word that only appears in deleted searches, since notes are kept and
 * logged. It drops some harmless notes too, which is the safe way to be wrong.
 */
function repeats(need: string, deleted: SavedSearch[], kept: SavedSearch[]) {
	const wordsIn = (searches: SavedSearch[]) =>
		searches.flatMap(({ query }) => normalize(query).split(' '));
	const known = new Set(wordsIn(kept));
	const text = normalize(need);
	return wordsIn(deleted).some(
		// Short words such as "of" say nothing, but names can be short in Chinese or Japanese
		(word) =>
			!known.has(word) && (word.length > 2 || /[^\x00-\x7f]/.test(word)) && text.includes(word)
	);
}
