// Answers the keeper's addresses on this computer, for development and tests:
//   REQUESTS_DIR=<folder> SITE_URL=http://localhost:5180 npm run dev:keeper
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import * as answers from './api/answers.js';
import * as page from './api/pages/[id]/index.js';
import * as report from './api/pages/[id]/report.js';
import * as pages from './api/pages/index.js';
import * as collect from './api/release-counts/collect.js';
import * as status from './api/release-counts/status.js';
import * as frozen from './api/frozen.js';
import * as inbox from './api/inbox.js';
import * as requests from './api/requests.js';
import * as check from './api/searches/check.js';
import * as searches from './api/searches/index.js';
import * as searchNotes from './api/searches/notes.js';
import * as searchesStatus from './api/searches/status.js';

type Handler = (request: Request) => Promise<Response>;
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
const routes: Record<string, Partial<Record<Method, Handler>>> = {
	'/api/answers': answers,
	'/api/frozen': frozen,
	'/api/inbox': inbox,
	'/api/pages': pages,
	'/api/pages/[id]': page,
	'/api/pages/[id]/report': report,
	'/api/requests': requests,
	'/api/searches': searches,
	'/api/searches/check': check,
	'/api/searches/notes': searchNotes,
	'/api/searches/status': searchesStatus,
	'/api/release-counts/collect': collect,
	'/api/release-counts/status': status
};

createServer(async (req, res) => {
	const url = new URL(req.url ?? '/', 'http://localhost');
	const route = routes[url.pathname.replace(/^(\/api\/pages)\/[^/]+/, '$1/[id]')];
	const handler = route?.[req.method as Method];
	if (!handler) return res.writeHead(route ? 405 : 404).end();
	const chunks: Buffer[] = [];
	for await (const chunk of req) chunks.push(chunk);
	const headers = new Headers(req.headers as Record<string, string>);
	const body = chunks.length ? Buffer.concat(chunks) : undefined;
	try {
		const response = await handler(new Request(url, { method: req.method, headers, body }));
		res.writeHead(response.status, Object.fromEntries(response.headers));
		if (!response.body) return res.end();
		const stream = Readable.fromWeb(response.body as ReadableStream);
		res.on('close', () => stream.destroy());
		stream.pipe(res);
	} catch (err) {
		console.error(err);
		res.writeHead(500).end();
	}
}).listen(Number(process.env.PORT ?? 5181));
