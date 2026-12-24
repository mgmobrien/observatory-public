import type { Answer } from '$lib/answers/api';
import type { createAsker } from '$lib/answers/ask';
import { SEARCHES_PATH, type AnswerUse } from './api';

/**
 * Sends each finished search once, so that we learn what people look for. While someone types,
 * "kan", "kanb" and "kanban" are one search. A question goes with its answer, which of the answer's
 * links were pressed, and what came next. Nothing about the person is sent or remembered.
 */
export function createSearchRecorder(asker: ReturnType<typeof createAsker>) {
	let current = '';
	let sent = '';
	/** What `current` was answered, and what became of it */
	let given: AnswerUse | undefined;
	/** An answered question that made way for new words. They may turn into the next question. */
	let last: { query: string; answer: AnswerUse } | undefined;

	function send(query: string, answer?: AnswerUse) {
		fetch(SEARCHES_PATH, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ query, answer }),
			// Lets it arrive although the page is closing
			keepalive: true
		}).catch(() => {});
	}

	function sendLast(next: AnswerUse['next']) {
		if (!last) return;
		const { query, answer } = last;
		// Someone who pressed a link found something to open, and didn't just close the answer
		const isOver = next === 'closed' && answer.pressed.length > 0;
		send(query, { ...answer, next: answer.next ?? (isOver ? undefined : next) });
		last = undefined;
	}

	/** Makes way for new words */
	function moveOn() {
		if (given) {
			sendLast('closed');
			last = { query: current, answer: given };
		} else if (current && current !== sent) send(current);
		if (current) sent = current;
		current = '';
		given = undefined;
	}

	/** Call when someone is done: they opened something or left */
	function finish() {
		moveOn();
		sendLast('closed');
	}

	/** Call when a search has results */
	function saw(query: string) {
		const words = query.trim();
		if (words.length < 2) return;
		if (given ? words === current : current.startsWith(words)) return;
		if (given || !words.startsWith(current)) moveOn();
		current = words;
	}

	function answered(question: string, answer: Answer | null) {
		saw(question);
		if (answer?.isUrgent) {
			// Nobody's worst moment belongs in our records
			current = '';
			return;
		}
		given = {
			text: answer?.text ?? '',
			links: [
				...new Set([...(answer?.links ?? []), ...(answer?.textLinks ?? [])].map((l) => l.href))
			],
			pressed: []
		};
	}

	asker.subscribe(({ status, question, answer }) => {
		if (status === 'answered' || status === 'none') answered(question, answer);
	});

	return {
		saw,
		/** Asks the Observatory agent */
		ask(question: string) {
			saw(question);
			sendLast('asked');
			asker.ask(question);
		},
		/** Call when a link in the results is opened */
		opened(href: string) {
			if (given && href.startsWith('/requests')) given.next = 'feedback';
			else if (given?.links.includes(href) && !given.pressed.includes(href))
				given.pressed.push(href);
		},
		/** Like `opened`, for a press anywhere in the results. Someone may still come back from a new tab. */
		pressed(event: MouseEvent) {
			const href = (event.target as Element).closest('a')?.getAttribute('href');
			if (!href) return;
			this.opened(href);
			if (!event.button && !event.ctrlKey && !event.metaKey && !event.shiftKey) finish();
		},
		/** Call when the box is emptied */
		cleared: moveOn,
		finish
	};
}
