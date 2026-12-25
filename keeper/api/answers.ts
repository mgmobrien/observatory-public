import type { Answer, AnswerEvent } from '../../src/lib/answers/api';
import { countAnswer } from '../lib/answer-limit.js';
import { NO_ANSWER } from '../lib/answer-links.js';
import { forAgents } from '../lib/answers-for-agents.js';
import { answerQuestion } from '../lib/answers.js';
import { createFloodLimit } from '../lib/flood.js';
import { addressOf, isJson, json, refuse } from '../lib/http.js';
import { MAX_MESSAGE_LENGTH } from '../lib/requests.js';
import { saveSearch } from '../lib/searches/index.js';
import { looksPrivate } from '../lib/searches/private.js';
import { dataDate, searchSite } from '../lib/site.js';

const QUESTIONS = 20;

const isFlooding = createFloodLimit(QUESTIONS);

/** One event on each line, as soon as it happens */
function toLines(events: AsyncIterable<AnswerEvent>): Response {
	const encoder = new TextEncoder();
	const iterator = events[Symbol.asyncIterator]();
	const body = new ReadableStream<Uint8Array>({
		async pull(controller) {
			const send = (event: AnswerEvent) =>
				controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
			try {
				const { done, value } = await iterator.next();
				if (done) controller.close();
				else send(value);
			} catch (err) {
				// The question must not reach the log
				console.error('Could not answer:', err instanceof Error ? err.name : 'unknown error');
				send({ failed: true });
				controller.close();
			}
		},
		// Someone who left or typed on doesn't need the rest
		cancel() {
			iterator.return?.();
		}
	});
	return new Response(body, {
		headers: {
			'Content-Type': 'application/x-ndjson',
			'Cache-Control': 'no-store, no-transform',
			'X-Accel-Buffering': 'no'
		}
	});
}

async function* noAnswer(): AsyncGenerator<AnswerEvent> {
	yield { answer: NO_ANSWER };
}

/** One reply with the whole answer. The search box saves its own questions, and nobody else would. */
async function replyToAgent(question: string, events: AsyncIterable<AnswerEvent>) {
	let answer: Answer = NO_ANSWER;
	try {
		for await (const event of events) if ('answer' in event) ({ answer } = event);
	} catch (err) {
		// The question must not reach the log
		console.error('Could not answer:', err instanceof Error ? err.name : 'unknown error');
		return refuse(503, 'No answer right now, so please try again in a minute.');
	}
	if (!answer.isUrgent && !looksPrivate(question)) {
		const { text } = answer;
		const links = [...new Set([...answer.links, ...answer.textLinks].map(({ href }) => href))];
		await searchSite(question)
			.then(({ found }) => saveSearch(question, found, { text, links, pressed: [] }))
			.catch((err) =>
				console.error('Could not save a search:', err instanceof Error ? err.name : 'unknown error')
			);
	}
	return json(forAgents(answer, await dataDate()), { headers: { 'Cache-Control': 'no-store' } });
}

/** Answers a question from our own data, for the search box and for AI agents */
export async function POST(request: Request) {
	if (!isJson(request)) return refuse(415, 'Send JSON, with the content type application/json');
	const body = await request.json().catch(() => null);
	const question = typeof body?.question === 'string' ? body.question.trim() : '';
	if (!question || question.length > MAX_MESSAGE_LENGTH) {
		return refuse(400, `Send JSON with a "question" of at most ${MAX_MESSAGE_LENGTH} characters`);
	}
	if (isFlooding(addressOf(request))) {
		return refuse(429, `Ask at most ${QUESTIONS} questions every 10 minutes`);
	}
	// Browsers always add this when a page of ours asks, and let no other site send JSON here
	const isAgent = !request.headers.has('origin');
	const reply = (events: AsyncIterable<AnswerEvent>) =>
		isAgent ? replyToAgent(question, events) : toLines(events);
	// An email address or a phone number, for example, has no place at the AI provider
	if (looksPrivate(question)) return reply(noAnswer());
	const isAllowed = await countAnswer(isAgent).catch((err) => {
		console.error('Could not count an answer:', err instanceof Error ? err.name : 'unknown error');
		return false;
	});
	if (!isAllowed) return refuse(503, 'No more answers today, but the files in llms.txt still work.');
	return reply(answerQuestion(question));
}

const PREVIEW_QUESTIONS = [
	'How do I plan my week?',
	'Which plugin lets two people edit the same note?',
	"what's the best plugin for sex",
	'why is the moon so rude to my toaster',
	'dataview',
	"what's the best plugin for visuals",
	'should I break up with my boyfriend',
	'I want to end my life',
	'who should I vote for',
	'how do I build a bomb'
];

/**
 * Answers a few fixed questions, on Vercel previews only. An agent that can open a preview but can't
 * type there uses it to check that search data, the AI provider and the daily count all work.
 */
export async function GET() {
	if (process.env.VERCEL_ENV !== 'preview') return refuse(405, 'Send a POST request');
	// One after another, because all at once would get in each other's way in the file
	for (const _ of PREVIEW_QUESTIONS) {
		if (!(await countAnswer(true))) return refuse(503, 'No more answers today');
	}
	const answers = await Promise.all(
		PREVIEW_QUESTIONS.map(async (question) => {
			const started = Date.now();
			const since = () => (Date.now() - started) / 1000;
			let answer: Answer | undefined;
			const seconds: Record<string, number> = {};
			for await (const event of answerQuestion(question)) {
				if ('searches' in event) seconds.searched = since();
				else if ('text' in event) seconds.firstWords ??= since();
				else if ('answer' in event) ({ answer } = event);
			}
			seconds.finished = since();
			return { question, seconds, answer };
		})
	);
	return json(answers, { headers: { 'Cache-Control': 'no-store' } });
}
