import { writable } from 'svelte/store';
import { foundSomething, type SearchResponse } from '$lib/search/api';
import { normalize } from '$lib/search/words';
import { ANSWERS_PATH, type Answer, type AnswerEvent, type TextLink } from './api';

export interface AskState {
	/** What was asked */
	question: string;
	/** `none`: we have no answer. `failed`: we couldn't get one, for example at the daily limit. */
	status: 'idle' | 'thinking' | 'writing' | 'answered' | 'none' | 'failed';
	/** What the Observatory agent searched for, once it has */
	searches: string[];
	/** How many plugins it reads about */
	pluginCount: number;
	/** What it has written so far */
	text: string;
	textLinks: TextLink[];
	/** Complete, once it is */
	answer: Answer | null;
}

const IDLE: AskState = {
	status: 'idle',
	question: '',
	searches: [],
	pluginCount: 0,
	text: '',
	textLinks: [],
	answer: null
};

const QUESTION_START =
	/^(how|what|whats|which|why|who|where|when|can|could|is|are|does|do|should|would|will|i|help|best way|any way|looking for|need|want)\b/i;

export function looksLikeQuestion(text: string) {
	const words = text.trim();
	return words.endsWith('?') || (words.split(/\s+/).length > 2 && QUESTION_START.test(words));
}

/** Whether an answer helps more than the results: they don't fit, or someone typed a question */
export function needsAnswer(query: string, results: SearchResponse) {
	const words = normalize(query);
	// A plugin's own name can read like a question
	if (results.plugins.some(({ name }) => normalize(name).startsWith(words))) return false;
	const isPartly = results.kind === 'some' && !results.sure && !results.categories.length;
	return !foundSomething(results) || isPartly || looksLikeQuestion(query);
}

/** The state after one more line from the server */
export function addEvent(state: AskState, event: AnswerEvent): AskState {
	if ('searches' in event) return { ...state, ...event };
	if ('text' in event) return { ...state, status: 'writing', ...event };
	if ('failed' in event) return { ...state, status: 'failed', text: '', textLinks: [] };
	const { answer } = event;
	return answer.text
		? { ...state, status: 'answered', text: answer.text, textLinks: answer.textLinks, answer }
		: { ...state, status: 'none', text: '', textLinks: [] };
}

/** The first `length` letters of an answer, cut into plain words and links */
export function toParts(text: string, links: TextLink[], length = text.length) {
	const parts: Array<{ words: string; href?: string }> = [];
	let from = 0;
	for (const { start, end, href } of links) {
		if (start >= length) break;
		parts.push({ words: text.slice(from, start) });
		parts.push({ words: text.slice(start, Math.min(end, length)), href });
		from = end;
	}
	if (from < length) parts.push({ words: text.slice(from, length) });
	return parts.filter(({ words }) => words);
}

async function* readLines(body: ReadableStream<Uint8Array>) {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let rest = '';
	for (;;) {
		const { done, value } = await reader.read();
		if (done) return;
		const lines = (rest + decoder.decode(value, { stream: true })).split('\n');
		rest = lines.pop() ?? '';
		yield* lines;
	}
}

/** Asks the Observatory agent, and remembers its answers until the page is closed */
export function createAsker() {
	const { subscribe, set } = writable<AskState>(IDLE);
	const known = new Map<string, AskState>();
	let request: AbortController | undefined;
	/** The question that is being answered */
	let waiting = '';

	function clear() {
		request?.abort();
		waiting = '';
		set(IDLE);
	}

	async function ask(text: string) {
		const question = text.trim();
		// Pressing Enter again must not start over
		if (question === waiting) return;
		clear();
		const before = known.get(question);
		if (before) return set(before);
		waiting = question;
		const { signal } = (request = new AbortController());
		let state: AskState = { ...IDLE, status: 'thinking', question };
		set(state);
		try {
			const response = await fetch(ANSWERS_PATH, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ question }),
				signal
			});
			if (!response.ok || !response.body) throw new Error(`Status ${response.status}`);
			for await (const line of readLines(response.body)) {
				if (signal.aborted) return;
				state = addEvent(state, JSON.parse(line));
				set(state);
			}
		} catch {
			// Said by the state
		}
		if (signal.aborted) return;
		waiting = '';
		if (state.status === 'answered' || state.status === 'none') known.set(question, state);
		else set(addEvent(state, { failed: true }));
	}

	return { subscribe, ask, clear };
}
