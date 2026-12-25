import { createFloodLimit } from '../../lib/flood.js';
import { addressOf, isJson, json, refuse } from '../../lib/http.js';
import { canSave, getGallery, problemWith, savePage } from '../../lib/saved-pages.js';
import { SITE } from '../../lib/site.js';

const LIMIT = 20;
const isFlooding = createFloodLimit(LIMIT);
const CLOSED = 'Saving pages is closed right now';

/** The pages in the gallery, newest first */
export async function GET() {
	if (!canSave()) return refuse(404, CLOSED);
	return json({ pages: await getGallery() }, { headers: { 'Cache-Control': 'public, s-maxage=30, max-age=0' } });
}

export async function POST(request: Request) {
	if (!canSave()) return refuse(404, CLOSED);
	if (!isJson(request)) return refuse(415, 'Send JSON, with the content type application/json');
	const body = await request.json().catch(() => null);
	const problem = problemWith(body?.html);
	if (problem) return refuse(400, problem);
	if (isFlooding(addressOf(request))) return refuse(429, `Save at most ${LIMIT} pages every 10 minutes`);

	let saved;
	try {
		saved = await savePage(body.html, body.gallery === true);
	} catch (err) {
		console.error('Could not save a page:', err instanceof Error ? err.name : 'unknown error');
		return refuse(503, 'The page could not be saved, so please try again later.');
	}
	if (!saved) return refuse(503, 'Too many pages were saved today, so please try again tomorrow.');
	const link = `${SITE}/p/${saved.id}`;
	return json(
		// The site reads the key behind "#key=" (`KEY_PREFIX` in `src/lib/custom-pages/saved.ts`)
		{ link, privateLink: `${link}#key=${saved.key}`, id: saved.id, key: saved.key },
		{ status: 201, headers: { 'Cache-Control': 'no-store' } }
	);
}
