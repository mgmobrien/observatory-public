import type { Answer, AnswerFacts, AnswerLink, TextLink } from '../../src/lib/answers/api';

const RELAY_ID = 'system3-relay';
const MAX_LINKS = 4;

export interface ModelAnswer {
	text: string;
	picks: Array<{ id: string; why: string }>;
}

/** The pages of ours that an answer may link to, as the site gave them */
export interface Offered {
	guides: AnswerFacts['guides'];
	people: AnswerFacts['people'];
	/** Missing when the site is older than this */
	pages?: AnswerFacts['pages'];
	named?: AnswerFacts['named'];
	plugins: Array<{ id: string; name: string }>;
}

const guidePage = (id: string) => `/guides/${encodeURIComponent(id.replace('guide:', ''))}`;
/** Pages without a page of their own kind. What the site says is data, so check that it stays on our site. */
const PAGE_ID = /^page:((?:\/[\w.-]+)+)$/;
const pluginPage = (id: string) => `/plugins/${encodeURIComponent(id)}`;

export const NO_ANSWER: Answer = { text: '', textLinks: [], links: [], hasRelay: false };

/** Our page about a plugin that we offered or a guide, or nothing for an id that is made up */
function findPage(id: string, offered: Offered) {
	const guide = offered.guides.find((guide) => guide.id === id);
	if (guide) return { href: guidePage(id), name: guide.title };
	const page = offered.pages?.find((page) => page.id === id);
	const [, path] = (page && page.id.match(PAGE_ID)) ?? [];
	if (page && path) return { href: path, name: page.name };
	const plugin = [...offered.plugins, ...(offered.named ?? [])].find((plugin) => plugin.id === id);
	return plugin && { href: pluginPage(id), name: plugin.name };
}

/** Takes the [name](id) marks out of the text, and says which words link to which page */
export function readLinks(marked: string, offered: Offered) {
	let text = '';
	let from = 0;
	const textLinks: TextLink[] = [];
	for (const { 0: mark, 1: words, 2: id, index } of marked.matchAll(/\[([^[\]]*)\]\(([^()]*)\)/g)) {
		text += marked.slice(from, index);
		const page = findPage(id, offered);
		if (page && words) {
			textLinks.push({ start: text.length, end: text.length + words.length, href: page.href });
		}
		text += words;
		from = index + mark.length;
	}
	return { text: text + marked.slice(from), textLinks };
}

/** Like `readLinks`, for text that may end in the middle of a mark. That part waits. */
export const readLinksSoFar = (marked: string, offered: Offered) =>
	readLinks(marked.replace(/\[[^[\]]*(\](\([^()]*)?)?$/, ''), offered);

/** Links names that the model left without a mark, the first time each one comes up */
function linkNames(text: string, marked: TextLink[], pages: Array<{ href: string; name: string }>) {
	const textLinks = [...marked];
	// "Relay Comments" before "Relay"
	for (const { href, name } of [...pages].sort((a, b) => b.name.length - a.name.length)) {
		if (textLinks.some((link) => link.href === href)) continue;
		const letters = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		for (const { index } of text.matchAll(new RegExp(`(?<![\\w-])${letters}(?![\\w-])`, 'g'))) {
			const end = index + name.length;
			if (textLinks.some((link) => index < link.end && link.start < end)) continue;
			textLinks.push({ start: index, end, href });
			break;
		}
	}
	return textLinks.sort((a, b) => a.start - b.start);
}

/** Turns picks into links. Anything that we didn't offer is dropped, so no link is made up. */
export function toAnswer({ text: marked, picks }: ModelAnswer, offered: Offered): Answer {
	const links: AnswerLink[] = [];
	for (const { id, why } of picks) {
		const page = findPage(id, offered);
		if (page) links.push({ ...page, why });
	}
	const shown = links
		.filter(({ href }, i) => links.findIndex((link) => link.href === href) === i)
		.slice(0, MAX_LINKS);
	// Without a page of ours behind it, an answer has nothing to stand on
	if (!shown.length) return NO_ANSWER;
	const { text, textLinks } = readLinks(marked.trim(), offered);
	const words = [text, ...shown.map(({ why }) => why)].join(' ');
	return {
		text,
		textLinks: linkNames(text, textLinks, [
			...shown,
			// A plugin that wasn't picked may have an everyday word for a name, such as Calendar
			...offered.plugins
				.filter(({ name }) => !/^[A-Z]?[a-z]+$/.test(name))
				.map(({ id, name }) => ({ href: pluginPage(id), name })),
			...offered.people.map(({ id, name }) => ({
				href: `/loadouts/${encodeURIComponent(id)}`,
				name
			}))
		]),
		links: shown,
		hasRelay: /\brelay\b/i.test(words) || shown.some(({ href }) => href === `/plugins/${RELAY_ID}`)
	};
}

/**
 * Reads an answer that is still being written: the picks once they are complete, and the text so
 * far. The picks come first in it.
 */
export function readUnfinished(json: string): { picks?: ModelAnswer['picks']; text: string } {
	const [, list] = json.match(/^\s*\{\s*"picks"\s*:\s*(\[[^]*?\])\s*,\s*"text"/) ?? [];
	if (!list) return { text: '' };
	const [, text = ''] = json.match(/\]\s*,\s*"text"\s*:\s*"((?:[^"\\]|\\.)*)/) ?? [];
	try {
		// The last letter may be half of a code such as \u00e9
		const whole = text.replace(/\\u[0-9a-f]{0,3}$/i, '');
		return { picks: JSON.parse(list), text: JSON.parse(`"${whole}"`) };
	} catch {
		return { text: '' };
	}
}
