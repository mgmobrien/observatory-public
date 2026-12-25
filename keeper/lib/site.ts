import type { AnswerFacts, AnswerTopic } from '../../src/lib/answers/api';

/**
 * Asks the public site what it knows. The site's code can come from anyone, so what it says is
 * only ever data here: it is never run, and it can't ask for anything that is kept here.
 */
export const SITE = process.env.SITE_URL || 'https://observatory.md';
const MAX_LENGTH = 200_000;

export interface SitePlugin {
	name: string;
	author: string;
	/** The maker's name in Obsidian's list, when we show another */
	listedAuthor?: string;
}

interface SiteSearch {
	/** Whether anything fits the words */
	found: boolean;
	plugins: SitePlugin[];
}

async function ask<T>(path: string, body: unknown): Promise<T> {
	const response = await fetch(SITE + path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw new Error(`The site answered ${response.status}`);
	const text = await response.text();
	if (text.length > MAX_LENGTH) throw new Error('The site answered too much');
	return JSON.parse(text);
}

export const searchSite = (query: string) => ask<SiteSearch>('/api/search', { query });

/** The question comes first. A site that is older than this doesn't know topics, and leaves out their numbers. */
export const factsFor = (searches: string[], topics: AnswerTopic[]) =>
	ask<AnswerFacts>('/api/facts', { searches, topics });

/** The day our data goes up to */
export async function dataDate(): Promise<string> {
	const response = await fetch(`${SITE}/observatory/this-week.json`, {
		signal: AbortSignal.timeout(10_000)
	});
	return String((await response.json()).end);
}
