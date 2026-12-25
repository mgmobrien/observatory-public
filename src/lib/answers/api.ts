export const ANSWERS_PATH = '/api/answers';

export interface AnswerLink {
	href: string;
	name: string;
	/** Why it fits, in a few words */
	why: string;
}

/** Words in the text of an answer that link to a page of ours, from letter `start` up to `end` */
export interface TextLink {
	start: number;
	end: number;
	href: string;
}

export interface Answer {
	/** A few sentences, or empty when we have nothing that helps */
	text: string;
	/** The plugins, guides and people that the text names, in order */
	textLinks: TextLink[];
	links: AnswerLink[];
	/** Whether it names Relay, whose makers also make this site */
	hasRelay: boolean;
	/** Whether the person may be in danger. Never save such a question. */
	isUrgent?: boolean;
}

/** What the numbers on our pages are about. `named` is about the plugins that the question names. */
export type AnswerTopic =
	| 'categories'
	| 'plugins'
	| 'new'
	| 'updates'
	| 'departed'
	| 'makers'
	| 'themes'
	| 'awards'
	| 'people'
	| 'obsidian'
	| 'named';

/** The numbers of one page, as sentences in which [name](id) marks what has a page of ours */
export interface AnswerNumbers {
	page: string;
	name: string;
	lines: string[];
}

/** What POST /api/facts returns: all that an answer may use, each with a page of ours behind it */
export interface AnswerFacts {
	guides: Array<{ id: string; title: string; answer: string }>;
	/** People whose setup we show */
	people: Array<{ id: string; name: string }>;
	/** Things that Obsidian does by itself */
	builtIn: string[];
	/** Pages of ours that an answer may link to, and what they show. Missing on an older site. */
	pages?: Array<{ id: string; name: string; shows?: string }>;
	/** The numbers about the topics asked for */
	numbers?: AnswerNumbers[];
	/** Plugins that only the numbers name */
	named?: Array<{ id: string; name: string }>;
	plugins: Array<{
		id: string;
		name: string;
		does: string;
		category?: string;
		downloads: number;
		/** Downloads in the last seven days */
		week?: number;
		lastUpdate?: string;
		usedBy?: Array<{ name: string; job: string; reason?: string }>;
	}>;
}

/** Says beside a plugin of ours, in an answer that links to it, who makes it */
export const BY_US = 'by us, the people behind Observatory';

const OUR_PAGES = ['/plugins/system3-relay', '/plugins/relay-comments'];

export const isOurs = ({ href }: { href: string }) => OUR_PAGES.includes(href);

/**
 * What POST /api/answers returns for {"question": "..."}: one of these on each line, as it happens.
 * `text` is everything written so far. The last line is an `answer` or `failed`.
 */
export type AnswerEvent =
	| { searches: string[]; pluginCount: number }
	| { text: string; textLinks: TextLink[] }
	| { answer: Answer }
	| { failed: true };
