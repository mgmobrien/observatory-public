/**
 * How search reads text. Both the site-wide search and the filter on category tables use this,
 * so that the same words find the same plugins.
 */

/** Words that say how someone asks, not what they want. Dropped when other words remain. */
const FILLER = new Set(
	(
		'a an the i im my me we our you your it its is are am be do does did have has had how what which who ' +
		'why when where can could should would will to for of in on with by and or from into that this there ' +
		'any some something anything like similar best good better most popular top alternative alternatives ' +
		'still maintained abandoned find want wants need needs looking use using way let lets allow allows ' +
		'plugin plugins obsidian'
	).split(' ')
);

/** Lower case, without accents, with everything but letters and digits turned into spaces */
export function normalize(text: string | null | undefined): string {
	return (text ?? '')
		.toLowerCase()
		.replace(/['’]/g, '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.normalize('NFC')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();
}

/** "not", "cod" or "fil", which "note", "code" and "file" leave without their ending */
const SHORT_WITHOUT_E = /^[^aeiou][aeiouy][^aeiouwxy]$/;

/**
 * Removes a common English ending, so that "collaborate" and "collaboration" agree. The result
 * is only used to compare words, so it doesn't have to be a word itself.
 */
export function stem(word: string): string {
	for (const ending of [
		'ations',
		'ation',
		'ating',
		'ative',
		'ators',
		'ator',
		'ated',
		'ates',
		'ate'
	]) {
		if (word.endsWith(ending) && word.length - ending.length >= 4)
			return word.slice(0, -ending.length);
	}
	for (const ending of ['ings', 'ing', 'ers', 'er', 'ies', 'ed', 'es', 's', 'y', 'e']) {
		if (!word.endsWith(ending) || word.length - ending.length < 3) continue;
		const rest = word.slice(0, -ending.length);
		// Short words such as "note" keep their "e", or "notes" would match "not"
		return SHORT_WITHOUT_E.test(rest) && /^[ei]/.test(ending) && ending !== 'ies'
			? `${rest}e`
			: rest;
	}
	return word;
}

/** The words of a search that say what someone wants */
export function searchWords(query: string): string[] {
	const words = [...new Set(normalize(query).split(' ').filter(Boolean))];
	const useful = words.filter((word) => !FILLER.has(word));
	return useful.length ? useful : words;
}

/** Whether a search only has words such as "how do I", which say nothing about what someone wants */
export function isOnlyFiller(query: string): boolean {
	return normalize(query)
		.split(' ')
		.every((word) => FILLER.has(word));
}

/** Whether normalized text holds every word, in any order and with any common ending */
export function hasEveryWord(text: string, words: string[]): boolean {
	return words.every((word) => {
		if (text.includes(word)) return true;
		const wordStem = stem(word);
		return (
			text.includes(wordStem) && text.split(' ').some((candidate) => stem(candidate) === wordStem)
		);
	});
}
