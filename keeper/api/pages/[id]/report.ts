import { createFloodLimit } from '../../../lib/flood.js';
import { addressOf, isJson, json, pageIdOf, refuse } from '../../../lib/http.js';
import { canSave, reportPage, unfinished } from '../../../lib/saved-pages.js';

const LIMIT = 5;
const isFlooding = createFloodLimit(LIMIT);

export async function POST(request: Request) {
	if (!isJson(request)) return refuse(415, 'Send JSON, with the content type application/json');
	if (isFlooding(addressOf(request))) return refuse(429, `Report at most ${LIMIT} pages every 10 minutes`);
	try {
		if (canSave() && (await reportPage(pageIdOf(request)))) {
			return json({ done: true }, { headers: { 'Cache-Control': 'no-store' } });
		}
	} catch (err) {
		return unfinished(err);
	}
	return refuse(404, 'There is no page with this id');
}
