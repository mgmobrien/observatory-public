// Finds choppy writing in the site's own words: very short sentences in a row, such as
// "59 downloads. All downloads so far." Say it in one sentence instead. See docs/style-guide.md.
//
//   node scripts/gate/check-sentences.mjs     lists them with file and line, and exits 1 if there are any
//
// It reads the text of every component and the strings in the code, so it also covers words that
// only show in rare cases, and the write-ups of plugins and categories in src/lib/data. It can't hear rhythm, so read your words aloud as well.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Neighbouring sentences are choppy when two of them, or three, have only this many words together */
const TOO_FEW = { 2: 12, 3: 24 };

/** Text that isn't ours to join: names, examples of what someone types, and drawings of a note */
const FINE = [
	/Forum: Dataview vs\. Bases/,
	// Notes and questions made up as examples
	/Met at the Lisbon meetup|Coffee with Ana|Garden shed hasn’t changed|Where in the cell|You share Garden plan/,
	// What to give an assistant, which reads better as separate instructions
	/It is a Git repository\. Don't change anything yet|This folder is my Obsidian vault|You check searches typed on|# How to keep this wiki|check the wiki\. Change nothing/,
	/Grey porcelain/
];

/** Written for the AI provider that answers questions, and never shown */
const PROMPTS = ['keeper/lib/answers.ts', 'src/lib/answer-numbers.ts'];

/** @param {string} text */
const words = (text) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}$]/u.test(word)).length;

/** Runs of two or three sentences that are too short to stand next to each other @param {string} text */
export function choppyRuns(text) {
	const sentences = text
		.replace(/\s+/g, ' ')
		.trim()
		// Not after an initial, as in "David V. Kimball"
		.split(/(?<=(?<!\b\p{Lu})[.!?][”"’)]?)\s+(?=[“"(]?[\p{Lu}\p{N}$])/u);
	return Object.entries(TOO_FEW).flatMap(([length, most]) =>
		sentences
			.map((_, i) => sentences.slice(i, i + +length))
			// A number alone is the count of a list, such as "1. Dataview"
			.filter((run) => run.length === +length && /\p{L}{2}/u.test(run[0]) && words(run.join(' ')) <= most)
			.map((run) => run.join(' '))
	);
}

/** @param {string} text */
const blank = (text) => text.replace(/[^\n]/g, ' ');
/** `${…}` counts as one word @param {string} text */
const filled = (text) => {
	let out = '';
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if (!depth && text.startsWith('${', i)) {
			out += '$X';
			depth = 1;
			i++;
		} else if (depth) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
		else out += text[i];
	}
	return out;
};

/**
 * The texts in one file, each with the line it starts on
 * @param {string} file @param {string} source
 */
export function textsOf(file, source) {
	/** @type {Array<[line: number, text: string]>} */
	const found = [];
	/** @param {number} index @param {string} text */
	const add = (index, text) => found.push([source.slice(0, index).split('\n').length, text]);
	if (file.endsWith('.svelte')) {
		const markup = source
			.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, blank)
			// Bold words that open a paragraph and end with a period are its label
			.replace(/<(strong|b)\b[^>]*>[^<]*[.?]<\/\1>/g, (label) => `<${blank(label).slice(2)}>`)
			// Words around a link or a bold word belong to one text
			.replace(/<\/?(?:a|b|strong|em|i|span|code|time|MakerName)\b(?:[^>{]|\{(?:[^{}]|\{[^{}]*\})*\})*>/g, blank)
			.replace(/\{[#:/@][^}]*\}/g, (tag) => `<${blank(tag).slice(2)}>`)
			.replace(/\{(?:[^{}]|\{[^{}]*\})*\}/g, (value) => `$X${blank(value).slice(2)}`);
		for (const { index, 1: text } of markup.matchAll(/>([^<>]+)(?=<)/g)) add(index, text);
	}
	const code = source.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|\s)\/\/.*$/gm, blank);
	for (const match of code.matchAll(/`((?:[^`\\]|\\.)*)`|(?<![\w}’])'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) {
		const text = match[1] ?? match[2] ?? match[3];
		// Drawings and code between two quotation marks aren't sentences
		if (!/<\w|=>|\?\?|:\{|^\{.*\}$|\n\s*(?:const|return)\b|;\s*$/.test(text)) add(match.index, filled(text));
	}
	return found;
}

/** @type {(folder: string) => string[]} */
const files = (folder) =>
	fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
		const at = path.join(folder, entry.name);
		if (entry.name === 'node_modules' || at === path.join('src', 'lib', 'data')) return [];
		return entry.isDirectory() ? files(at) : /\.(svelte|ts)$/.test(at) && !PROMPTS.includes(at) ? [at] : [];
	});

export function choppyPlaces() {
	const places = new Map();
	for (const file of ['src', 'keeper'].flatMap(files)) {
		for (const [line, text] of textsOf(file, fs.readFileSync(file, 'utf8'))) {
			for (const run of choppyRuns(text)) {
				if (!FINE.some((fine) => fine.test(text.replace(/\s+/g, ' ')))) places.set(`${file} ${run}`, `${file}:${line} ${run}`);
			}
		}
	}
	return [...places.values()];
}

/** Texts that agents wrote, such as the write-ups of plugins. The nightly update doesn't touch any of these. */
const WRITTEN = ['plugin-profiles', 'subcategory-texts', 'two-by-two', 'jobs.json', 'plugin-media.json'];
/** Copied from someone else word for word, so it stays as it is: `privacyQuote`, `needs[].quote`, `xWhy` */
const COPIED = /quote$|Why$/i;

/** The strings in a data file that are our own words, each with the way to it @type {(value: any, at?: string) => Array<[at: string, text: string]>} */
export const ownWords = (value, at = '') =>
	typeof value === 'string'
		? [[at, value]]
		: Object.entries(value ?? {}).flatMap(([key, inside]) => (COPIED.test(key) ? [] : ownWords(inside, at ? `${at}.${key}` : key)));

/** The same check for WRITTEN */
export function choppyWriteUps() {
	const folder = path.join('src', 'lib', 'data');
	return WRITTEN.flatMap((name) => {
		const at = path.join(folder, name);
		return name.endsWith('.json') ? [at] : fs.readdirSync(at).map((file) => path.join(at, file));
	}).flatMap((file) =>
		ownWords(JSON.parse(fs.readFileSync(file, 'utf8'))).flatMap(([at, text]) => choppyRuns(text).map((run) => `${file} ${at}: ${run}`))
	);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const places = [...choppyPlaces(), ...choppyWriteUps()];
	console.log(places.join('\n') || 'No very short sentences in a row');
	if (places.length) {
		console.error(`\n${places.length} to join into one sentence. See "Do not write in choppy, staccato sentences" in docs/style-guide.md.`);
		process.exitCode = 1;
	}
}
