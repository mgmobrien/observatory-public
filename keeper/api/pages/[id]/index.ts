import { createFloodLimit } from '../../../lib/flood.js';
import { addressOf, json, pageIdOf, refuse } from '../../../lib/http.js';
import {
	canSave,
	changePage,
	getPage,
	isMaker,
	problemWith,
	unfinished,
	type Change
} from '../../../lib/saved-pages.js';

const LIMIT = 60;
const isFlooding = createFloodLimit(LIMIT);
const NO_STORE = { headers: { 'Cache-Control': 'no-store' } };

const keyIn = (request: Request) =>
	/^Bearer ([\w-]{10,100})$/.exec(request.headers.get('authorization') ?? '')?.[1];

/** The page and its code, so that an agent can change it or start from it. With a key, also whether it fits. */
export async function GET(request: Request) {
	const id = pageIdOf(request);
	const page = canSave() && (await getPage(id));
	if (!page) return refuse(404, 'There is no page with this id');
	const key = keyIn(request);
	return json(key ? { ...page, mine: await isMaker(id, key) } : page, NO_STORE);
}

async function change(request: Request, what: Change | 'delete') {
	if (isFlooding(addressOf(request))) return refuse(429, `Make at most ${LIMIT} changes every 10 minutes`);
	const key = keyIn(request);
	const open = canSave() || what === 'delete';
	try {
		if (open && key && (await changePage(pageIdOf(request), key, what))) return json({ done: true }, NO_STORE);
	} catch (err) {
		return unfinished(err);
	}
	return refuse(404, 'There is no page with this id and key. Send the key as "Authorization: Bearer <key>".');
}

export async function PUT(request: Request) {
	const body = await request.json().catch(() => null);
	const what: Change = {};
	if (body?.html !== undefined) {
		const problem = problemWith(body.html);
		if (problem) return refuse(400, problem);
		what.html = body.html;
	}
	if (typeof body?.gallery === 'boolean') what.inGallery = body.gallery;
	if (!Object.keys(what).length) return refuse(400, 'Send JSON with "html", "gallery" or both');
	return change(request, what);
}

export const DELETE = (request: Request) => change(request, 'delete');
