import type { MatchKind } from './index';

export const SEARCH_PATH = '/api/search';
export const SEARCHES_PATH = '/api/searches';

/** An answer from the Observatory agent, and what someone did with it */
export interface AnswerUse {
	/** Empty when we had nothing that helps */
	text: string;
	/** The pages of ours that it linked to */
	links: string[];
	/** Those that were opened */
	pressed: string[];
	/** Left out when someone opened a link and did nothing else, and for agents */
	next?: 'asked' | 'feedback' | 'closed';
}
export const MAX_QUERY_LENGTH = 200;

/** What POST /api/search answers */
export interface SearchResponse {
	kind: MatchKind;
	/** Whether the first plugin is surely the one meant, so that Enter may open it */
	sure: boolean;
	/** Whether anything found fits what was typed */
	found: boolean;
	/** How many plugins match, of which `plugins` holds the first few */
	total: number;
	plugins: Array<{
		id: string;
		name: string;
		author: string;
		/** The maker's name in Obsidian's list, when we show another */
		listedAuthor?: string;
		description: string;
	}>;
	/** Plugins no longer in Obsidian's list, matched by name */
	departed: Array<{ id: string; name: string; lastListed: string }>;
	/** Plugins that only have a notice, matched by name */
	blocked: Array<{ id: string; name: string; notice: string }>;
	categories: Array<{ id: string; name: string; pluginCount: number }>;
	/** The level below, such as "Kanban boards" */
	subcategories: Array<{ id: string; name: string; category: string; pluginCount: number }>;
}

/** Said above results that are not simply what was asked for */
export const MATCH_NOTES: Partial<Record<MatchKind, string>> = {
	spelling: 'These include plugins that match a similar spelling.',
	some: 'No listed plugin matches every word, but these match most of them.',
	weak: 'Nothing really matches that, and these plugins only share parts of words with it.'
};

/** Whether nothing found surely fits, so that asking is a better next step than any result */
export function isPoorAnswer({
	kind,
	sure,
	categories,
	subcategories,
	departed,
	blocked
}: SearchResponse) {
	return (
		!sure &&
		!categories.length &&
		!subcategories.length &&
		!(kind === 'none' && (departed.length || blocked.length))
	);
}

/** Whether anything found fits what was typed */
export function foundSomething({
	kind,
	categories,
	subcategories,
	departed,
	blocked
}: Omit<SearchResponse, 'found'>) {
	return (
		(kind !== 'none' && kind !== 'weak') ||
		categories.length > 0 ||
		subcategories.length > 0 ||
		departed.length > 0 ||
		blocked.length > 0
	);
}
