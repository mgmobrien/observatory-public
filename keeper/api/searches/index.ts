import { createFloodLimit } from '../../lib/flood.js';
import { addressOf, isJson, refuse } from '../../lib/http.js';
import { MAX_MESSAGE_LENGTH } from '../../lib/requests.js';
import { saveSearch, type AnswerUse } from '../../lib/searches/index.js';
import { searchSite } from '../../lib/site.js';

const MAX_ANSWER_LENGTH = 1500;
const OUR_PAGE = /^\/(plugins|guides|loadouts)\/[\w-]+$/;
const NEXT = ['asked', 'feedback', 'closed'];

/** Anyone can send this, so only what an answer of ours can hold gets through */
function readAnswer(sent: unknown): AnswerUse | undefined {
	if (!sent || typeof sent !== 'object') return;
	const { text, links, pressed, next } = sent as Record<string, unknown>;
	const pages = (list: unknown) =>
		(Array.isArray(list) ? list : []).filter((href) => OUR_PAGE.test(href)).slice(0, 10);
	if (typeof text !== 'string' || text.length > MAX_ANSWER_LENGTH) return;
	return {
		text,
		links: pages(links),
		pressed: pages(pressed),
		next: NEXT.includes(next as string) ? (next as AnswerUse['next']) : undefined
	};
}

const isFlooding = createFloodLimit(60);

/** Saves a finished search. The search box sends it once, when someone is done with it. */
export async function POST(request: Request) {
	if (!isJson(request)) return refuse(415, 'Send JSON, with the content type application/json');
	const body = await request.json().catch(() => null);
	const query = typeof body?.query === 'string' ? body.query.trim() : '';
	if (query.length < 2) return refuse(400, 'Send JSON with a "query" string');

	// Longer text is something pasted rather than a search or a question
	if (query.length <= MAX_MESSAGE_LENGTH && !isFlooding(addressOf(request))) {
		try {
			await saveSearch(query, (await searchSite(query)).found, readAnswer(body.answer));
		} catch (err) {
			// The words must not reach the log
			console.error('Could not save a search:', err instanceof Error ? err.name : 'unknown error');
			return refuse(503, 'Not saved');
		}
	}
	return new Response(null, { status: 204 });
}
