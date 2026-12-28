import { json } from '../../lib/http.js';
import { health } from '../../lib/searches/health.js';

/** For the hourly check of the site. Anyone can open it, so it never holds words or counts. */
export async function GET() {
	return json(await health(), { headers: { 'Cache-Control': 'public, s-maxage=300' } });
}
