/**
 * Our own write-up of a plugin, one file per plugin in src/lib/data/plugin-profiles.
 *
 * The words were written from text by strangers, such as READMEs and release notes. So everything
 * here is shown as plain text, and no address comes from the write-up itself: links are built from
 * the plugin's repository, its version tags and our own list of plugins. The one exception is
 * `voices`, whose addresses come from our own collection of forum posts, articles and reports.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { guides } from './guides/guides';
import { nameSlug } from './plugin-names';
import { releaseNotes } from './release-notes';

export interface Quoted {
	/** Copied from the plugin's README, listing or release notes */
	quote: string;
}

/** A file as it was written. Fields that the page doesn't use are left out here. */
export interface PluginProfile {
	id: string;
	/** One or two sentences, shown in place of the maker's own line */
	description: string;
	about: string | null;
	/** Each finishes "I want to…" */
	uses: string[];
	/** What someone might type into a search engine to find it */
	searches?: string[];
	suits: string | null;
	notFor: string | null;
	needs: Array<Quoted & { what: string; optional: boolean }>;
	mobile: 'yes' | 'no' | 'partly' | 'not stated';
	mobileQuote: string | null;
	leavesDevice: 'yes' | 'optional' | 'no' | 'not stated';
	goesTo: string[];
	privacyQuote: string | null;
	/** When it goes online for anything besides the notes, such as a license check */
	onlineText?: string | null;
	onlineQuote?: string | null;
	related: Array<
		Quoted & {
			name: string;
			relation: 'alternative' | 'partner' | 'requirement' | 'based on';
			/** An app outside Obsidian. A plugin can have the same name, so it gets no link. */
			isApp?: boolean;
		}
	>;
	/** Finished sentences made from needs, leavesDevice and related. Without them, the page makes its own. */
	needsText?: string | null;
	privacyText?: string | null;
	relatedText?: string | null;
	changes?: {
		headline: string;
		themes: Array<{ title: string; text: string; versions: string[] }>;
		workingOn: string | null;
	} | null;
	voices?: Record<
		'praise' | 'complaints' | 'knownProblems' | 'switchedFrom' | 'switchedTo' | 'usedBeside',
		Voice[]
	> & {
		/** Separate people over all the lists */
		people: number;
		newestSourceDate: string | null;
	};
}

/** Something that people who use the plugin wrote about it, in our words */
export interface Voice {
	claim: string;
	/** Separate people who said it */
	people: number;
	sources: Array<{ url: string; date: string | null; kind: 'forum' | 'issue' | 'blog' | 'hn' }>;
	/** About lost notes, leaked data or a security hole. Someone opened the report to check it. */
	serious?: boolean;
	status?: 'open' | 'fixed' | 'unknown';
}

/** Some text, or text that links somewhere */
export type Piece = string | { text: string; href: string; quote?: string };

export interface WriteUp {
	description: string;
	about: string | null;
	uses: string[];
	suits: string[];
	needs: Piece[];
	notes: Piece[];
	changes: {
		headline: string;
		themes: Array<{
			title: string;
			text: string;
			versions: Array<{ text: string; href: string }>;
		}>;
		workingOn: string | null;
	} | null;
	related: Piece[];
	voices: { intro: string; groups: VoiceGroup[]; more: VoiceGroup[] } | null;
}

export interface VoiceGroup {
	title: string;
	items: Array<{ text: string; sources: Array<{ text: string; href: string }> }>;
}

const conjunction = new Intl.ListFormat('en-US', { type: 'conjunction' });
const list = {
	/** "a and b", or "a, such as b or c, and d" when an item has commas of its own */
	format: (items: string[]) =>
		items.length === 2 && items[0].includes(',') ? items.join(', and ') : conjunction.format(items),
	formatToParts: (items: string[]) => conjunction.formatToParts(items)
};

/** "list my notes", which finishes "I want to…", becomes "list your notes" */
const toReader = (text: string) =>
	text
		.replace(/\bI'm\b/g, "you're")
		.replace(/\bI am\b/g, 'you are')
		.replace(/\b(I|me)\b/g, 'you')
		.replace(/\bmy\b/g, 'your')
		.replace(/\bmyself\b/g, 'yourself')
		.replace(/\bmine\b/g, 'yours');

/** Lowercases words that only have a capital because they came first, and leaves names alone */
const inSentence = (text: string) =>
	text
		.replace(/\.$/, '')
		.replace(
			/^(A|An|The|At|One|Your|Any|People|Anyone|Someone|Those|Writers|Students|Researchers|Developers)\b/,
			(word) => word.toLowerCase()
		);

/**
 * Opens the plugin's page on GitHub, scrolled to the words when the browser can find them. When it
 * can't, because the words are in the listing or are formatted differently, the page just opens.
 */
export function sourceLink(repo: string, quote: string): string {
	const words = quote
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*`]/g, '')
		.trim()
		.split(/\s+/);
	const encode = (part: string[]) => encodeURIComponent(part.join(' ')).replace(/-/g, '%2D');
	const text =
		words.length > 12 ? `${encode(words.slice(0, 5))},${encode(words.slice(-4))}` : encode(words);
	return `https://github.com/${repo}#:~:text=${text}`;
}

/** Links the first mention of each related plugin that has a page here */
function linkNames(
	text: string,
	{ id: self, related }: PluginProfile,
	pluginNames: Record<string, string>
): Piece[] {
	const found = new Map<number, { name: string; id: string }>();
	// Longer names first, so that "Tasks" doesn't claim part of "Tasks Calendar"
	const apps = new Set(related.filter(({ isApp }) => isApp).map(({ name }) => name));
	const names = [...new Set(related.map(({ name }) => name))].sort((a, b) => b.length - a.length);
	const taken: Array<[number, number]> = [];
	for (const name of names) {
		const slug = nameSlug(name);
		const id = Object.hasOwn(pluginNames, slug) ? pluginNames[slug] : undefined;
		for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) {
			const end = at + name.length;
			const partOfWord =
				/[\p{L}\p{N}]$/u.test(text.slice(0, at)) || /^[\p{L}\p{N}]/u.test(text.slice(end));
			if (partOfWord || taken.some(([from, to]) => at < to && end > from)) continue;
			taken.push([at, end]);
			if (id && id !== self && !apps.has(name)) found.set(at, { name, id });
			break;
		}
	}
	const pieces: Piece[] = [];
	let from = 0;
	for (const [at, { name, id }] of [...found].sort(([a], [b]) => a - b)) {
		if (at > from) pieces.push(text.slice(from, at));
		pieces.push({ text: name, href: `/plugins/${encodeURIComponent(id)}` });
		from = at + name.length;
	}
	if (from < text.length) pieces.push(text.slice(from));
	return pieces;
}

const month = (date: string, style: 'short' | 'long') =>
	new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
		month: style,
		year: 'numeric',
		timeZone: 'UTC'
	});

/** The first few of each kind, with the rest kept for a closed list */
function prepareVoices(voices: NonNullable<PluginProfile['voices']>): WriteUp['voices'] {
	const { people, newestSourceDate } = voices;
	if (!people) return null;
	const kinds = { forum: 'Forum', issue: 'GitHub', blog: 'Article', hn: 'Hacker News' };
	const toItem = ({ claim, sources }: Voice) => ({
		text: claim,
		sources: sources
			.filter(({ url }) => url.startsWith('https://'))
			.map(({ url, date, kind }) => ({
				text: date ? `${kinds[kind]}, ${month(date, 'short')}` : kinds[kind],
				href: url
			}))
	});
	// Serious open problems come first. What one person said and nobody confirmed comes last.
	const rank = ({ serious, status, people }: Voice) => {
		if (!serious || status === 'fixed') return 1;
		if (status === 'open') return 0;
		return people > 1 ? 1 : 2;
	};
	const all: Array<[string, Voice[], number]> = [
		['What they like', voices.praise, 2],
		['What bothers them', voices.complaints, 2],
		['Problems they reported', [...voices.knownProblems].sort((a, b) => rank(a) - rank(b)), 2],
		['Moving to it or away from it', [...voices.switchedFrom, ...voices.switchedTo], 0],
		['What they use it with', voices.usedBeside, 0]
	];
	const part = (from: (shown: number) => [number, number?]) =>
		all
			.map(([title, items, shown]) => ({ title, items: items.slice(...from(shown)).map(toItem) }))
			.filter(({ items }) => items.length);
	const latest = newestSourceDate ? `, most recently in ${month(newestSourceDate, 'long')}` : '';
	const intro =
		people < 4
			? `We found only ${people === 1 ? 'one person' : `${['two', 'three'][people - 2]} people`} writing about it${latest}, so this may not be typical.`
			: `We found ${people} people writing about it in the forum, in articles, on Hacker News or in reports on GitHub${latest}.`;
	const onlyProblems = voices.knownProblems.length > 0 && !voices.praise.length;
	return {
		intro: onlyProblems
			? `${intro} Many people only write when something breaks, so a list of problems doesn’t show how most people find it.`
			: intro,
		groups: part((shown) => [0, shown]),
		more: part((shown) => [shown])
	};
}

/** What the page shows, with every sentence and link worked out during the build */
export function prepareWriteUp(
	profile: PluginProfile,
	repo: string | undefined,
	/** Names in addresses to plugin ids, from buildPluginNames */
	pluginNames: Record<string, string>
): WriteUp {
	const source = (quote: string | null): Piece[] =>
		repo && quote ? [' ', { text: 'Source', href: sourceLink(repo, quote), quote }] : [];

	const needs: Piece[] = [];
	const required = profile.needs.filter(({ optional }) => !optional);
	const optional = profile.needs.filter(({ optional }) => optional);
	if (profile.needsText) needs.push(profile.needsText);
	for (const [group, opening] of [
		[required, 'You need'],
		[optional, 'You can also add']
	] as const) {
		if (!group.length) continue;
		if (!profile.needsText) {
			if (needs.length) needs.push(' ');
			needs.push(`${opening} ${list.format(group.map(({ what }) => inSentence(what)))}.`);
		}
	}
	// One link for all the needs. Each need keeps its own quote in the file.
	needs.push(...source((required[0] ?? optional[0])?.quote ?? null));
	const mobile = {
		yes: 'It works on phones and tablets as well as computers.',
		partly: 'Only part of it works on phones and tablets.',
		no: 'It runs only on computers, not on phones or tablets.',
		'not stated': ''
	}[profile.mobile];
	if (mobile) {
		if (needs.length) needs.push(' ');
		needs.push(mobile, ...source(profile.mobileQuote));
	}

	const places = profile.goesTo.length
		? list.format(profile.goesTo.map(inSentence))
		: 'an outside service';
	const notes =
		profile.privacyText ||
		{
			yes: `Using it sends your notes, or parts of them, to ${places}.`,
			optional: `Depending on how you set it up, your notes or parts of them can go to ${places}.`,
			no: 'Its maker says that your notes stay on your device.',
			'not stated': ''
		}[profile.leavesDevice];

	const related: Piece[] = [];
	if (profile.relatedText) {
		related.push(
			...linkNames(profile.relatedText, profile, pluginNames),
			...source(profile.related.at(-1)?.quote ?? null)
		);
	}
	for (const [relation, opening] of [
		['alternative', 'It can take the place of'],
		['partner', 'It works together with'],
		['based on', 'It builds on'],
		['requirement', 'It depends on']
	] as const) {
		if (profile.relatedText) break;
		const group = profile.related.filter((other) => other.relation === relation);
		if (!group.length) continue;
		if (related.length) related.push(' ');
		related.push(`${opening} `);
		const parts = list.formatToParts(group.map(({ name }) => name));
		for (const { type, value } of parts) {
			const slug = nameSlug(value);
			const id =
				type === 'element' && Object.hasOwn(pluginNames, slug) ? pluginNames[slug] : undefined;
			related.push(
				id && id !== profile.id
					? { text: value, href: `/plugins/${encodeURIComponent(id)}` }
					: value
			);
		}
		related.push('.', ...source(group[group.length - 1].quote));
	}

	const guide = guides.find(({ plugins }) => plugins.includes(profile.id));
	if (guide) {
		const { slug, title, answer } = guide;
		if (related.length) related.push(' ');
		related.push(`${answer} Our guide has the details: `, {
			text: title,
			href: `/guides/${slug}`
		});
	}

	// A few are whole sentences, such as "It is built for one school's timetable."
	const sentence = (opening: string, text: string) =>
		/^It\b/.test(text) ? text : `${opening} ${inSentence(text)}.`;
	const suits = [
		profile.suits && sentence('It suits', profile.suits),
		profile.notFor && sentence('It is less useful for', profile.notFor)
	].filter((text): text is string => !!text);

	return {
		description: profile.description,
		about: profile.about,
		uses: profile.uses.map(toReader),
		suits,
		needs,
		notes: notes ? [notes, ...source(profile.privacyQuote ?? profile.onlineQuote ?? null)] : [],
		changes: profile.changes
			? {
					headline: profile.changes.headline,
					themes: profile.changes.themes.map(({ title, text, versions }) => ({
						title,
						text,
						versions: repo
							? versions.map((version) => ({
									text: version,
									href: releaseNotes(repo, version)
								}))
							: []
					})),
					workingOn: profile.changes.workingOn
				}
			: null,
		related,
		voices: profile.voices ? prepareVoices(profile.voices) : null
	};
}
