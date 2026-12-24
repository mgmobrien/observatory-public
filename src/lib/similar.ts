/**
 * Finds plugins that do a similar job, from their names, descriptions and tags, and from what our
 * own profiles say people do with them and would search for. A word that few plugins use counts for more. Among plugins that are
 * about as close, the more downloaded one comes first, because people are likelier to want it.
 *
 * Runs when the page data is generated. Imports here are relative because that is outside Vite.
 */
export interface Described {
	id: string;
	name: string;
	description: string;
	tags?: string[];
	/** From our own profile of the plugin: what people do with it, and what they'd search for */
	uses?: string[];
	searches?: string[];
	category?: string;
	/** Downloads this week */
	week: number;
}

const NAME_WEIGHT = 1;
/** Added when a maker says that the other plugin is an alternative */
const NAMED_ALTERNATIVE = 0.15;
const TAG_WEIGHT = 1.2;
const USE_WEIGHT = 1.2;
const SEARCH_WEIGHT = 0.8;
/** Added for a shared category, which the closest matches nearly always have */
const SAME_CATEGORY = 0.08;
/** Below this, two plugins only share a stray word */
const MIN_CLOSENESS = 0.16;
/** How much each tenfold step in downloads adds, as a share of the closeness */
const POPULARITY = 0.45;
/** A word used by more plugins than this says nothing about what a plugin does */
const COMMON_SHARE = 0.12;

const STOP_WORDS = new Set(
	(
		'a an and any are as at be between by can directly each easily easy every for from has have ' +
		'helps in inside into is it its like more new not note obsidian of on one or other out plugin ' +
		'plugins provides quickly simple so support supports that the their them then this to ' +
		'up use user users using vault via when where which while will with within without you your'
	).split(' ')
);

/** Lowercase words without plural endings, and pairs of characters for scripts without spaces */
export function words(text: string): string[] {
	const found: string[] = [];
	const spaced = text
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.toLowerCase()
		// Otherwise it would count as a plugin for tables
		.replace(/\btables? of contents\b/g, 'toc');
	for (const [word] of spaced.matchAll(/[\p{L}\p{N}]+/gu)) {
		if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(word)) {
			for (let i = 0; i < word.length - 1; i++) found.push(word.slice(i, i + 2));
			continue;
		}
		const stem = stemOf(word);
		if (stem.length > 1 && !STOP_WORDS.has(word) && !STOP_WORDS.has(stem)) found.push(stem);
	}
	return found;
}

function stemOf(word: string): string {
	if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
	if (word.length > 6 && word.endsWith('ing')) return word.slice(0, -3).replace(/(.)\1$/, '$1');
	if (word.length > 3 && word.endsWith('s') && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
	return word;
}

/** Ids of the most similar plugins in `candidates` for each of `plugins`, closest first */
export function findSimilar(
	plugins: Described[],
	candidates: Described[],
	count: number,
	/** Pairs that belong together rather than being alternatives, such as a plugin and its add-on */
	leaveOut: (plugin: string, candidate: string) => boolean = () => false,
	/** Pairs where one maker names the other plugin as an alternative */
	alternatives: (plugin: string, candidate: string) => boolean = () => false
): Map<string, string[]> {
	const raw = new Map<string, Map<string, number>>();
	const usedBy = new Map<string, number>();
	const weigh = (plugin: Described) => {
		const weights = new Map<string, number>();
		const add = (list: string[], weight: number) => {
			for (const word of new Set(list)) weights.set(word, (weights.get(word) ?? 0) + weight);
		};
		add(words(plugin.name), NAME_WEIGHT);
		add(words(plugin.description), 1);
		add((plugin.tags ?? []).flatMap(words), TAG_WEIGHT);
		add((plugin.uses ?? []).flatMap(words), USE_WEIGHT);
		add((plugin.searches ?? []).flatMap(words), SEARCH_WEIGHT);
		return weights;
	};
	for (const plugin of candidates) {
		const weights = weigh(plugin);
		raw.set(plugin.id, weights);
		for (const word of weights.keys()) usedBy.set(word, (usedBy.get(word) ?? 0) + 1);
	}

	const scale = (weights: Map<string, number>): Array<[string, number]> => {
		const scaled = [...weights].flatMap(([word, weight]): Array<[string, number]> => {
			const uses = usedBy.get(word) ?? 0;
			if (!uses || uses > Math.max(20, candidates.length * COMMON_SHARE)) return [];
			return [[word, weight * Math.log(candidates.length / uses)]];
		});
		const length = Math.hypot(...scaled.map(([, weight]) => weight)) || 1;
		return scaled.map(([word, weight]) => [word, weight / length]);
	};

	const index = new Map<string, { at: number[]; weights: number[] }>();
	candidates.forEach(({ id }, i) => {
		for (const [word, weight] of scale(raw.get(id)!)) {
			let entry = index.get(word);
			if (!entry) index.set(word, (entry = { at: [], weights: [] }));
			entry.at.push(i);
			entry.weights.push(weight);
		}
	});

	const popularity = candidates.map(({ week }) => 1 + POPULARITY * Math.log10(week + 1));
	const closeness = new Float64Array(candidates.length);
	const result = new Map<string, string[]>();
	for (const plugin of plugins) {
		closeness.fill(0);
		for (const [word, weight] of scale(raw.get(plugin.id) ?? weigh(plugin))) {
			const entry = index.get(word);
			if (!entry) continue;
			for (let k = 0; k < entry.at.length; k++)
				closeness[entry.at[k]] += weight * entry.weights[k];
		}
		const scored: Array<[string, number]> = [];
		closeness.forEach((value, i) => {
			const { id, category } = candidates[i];
			if (value < MIN_CLOSENESS || id === plugin.id || leaveOut(plugin.id, id)) return;
			const same = plugin.category && category === plugin.category;
			const named = alternatives(plugin.id, id);
			const close = value + (same ? SAME_CATEGORY : 0) + (named ? NAMED_ALTERNATIVE : 0);
			scored.push([id, close * popularity[i]]);
		});
		scored.sort((a, b) => b[1] - a[1]);
		result.set(
			plugin.id,
			scored.slice(0, count).map(([id]) => id)
		);
	}
	return result;
}
