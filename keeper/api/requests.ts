import { createFloodLimit } from '../lib/flood.js';
import { addressOf, isJson, json, refuse } from '../lib/http.js';
import { MAX_MESSAGE_LENGTH, saveRequest } from '../lib/requests.js';

const LIMIT = 10;

const isFlooding = createFloodLimit(LIMIT);

export async function POST(request: Request) {
	if (!isJson(request)) return refuse(415, 'Send JSON, with the content type application/json');
	const body = await request.json().catch(() => null);
	const message = typeof body?.message === 'string' ? body.message.trim() : '';
	if (!message) return refuse(400, 'Send JSON with a "message" string');
	if (message.length > MAX_MESSAGE_LENGTH) {
		return refuse(400, `Keep the message under ${MAX_MESSAGE_LENGTH} characters`);
	}
	if (body.from !== 'person' && body.from !== 'agent') {
		return refuse(400, '"from" must be "person" or "agent"');
	}

	if (isFlooding(addressOf(request))) {
		return refuse(429, `Send at most ${LIMIT} messages every 10 minutes`);
	}

	try {
		await saveRequest({ message, from: body.from });
	} catch (err) {
		// The message itself must not reach the log
		console.error('Could not save a request:', err instanceof Error ? err.name : 'unknown error');
		return refuse(503, 'The message could not be saved, so please try again later.');
	}
	return json({ saved: true }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}
