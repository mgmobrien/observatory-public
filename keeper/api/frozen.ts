import { json, refuse } from '../lib/http.js';
import { isDay, isOurFile, keepDay } from '../lib/frozen.js';

/**
 * One of our data files as it was on a day, for charts that people froze. Only the site asks.
 * What it sends is never saved: the keeper fetches the file from the site itself.
 */
export async function GET(request: Request) {
	const asked = new URL(request.url).searchParams;
	const day = asked.get('day') ?? '';
	const path = asked.get('path') ?? '';
	if (!isDay(day)) return refuse(400, 'Send a day such as 2026-12-24');
	if (!isOurFile(path)) return refuse(400, 'Only the data files of the site are kept');
	try {
		const kept = await keepDay(day, path);
		if ('contents' in kept) return json(kept.contents, { headers: { 'Cache-Control': 'public, s-maxage=86400, max-age=0' } });
		return refuse(...kept.refused);
	} catch (err) {
		console.error('Could not keep a frozen chart:', err instanceof Error ? err.name : 'unknown error');
		return refuse(503, 'Frozen charts are not available right now');
	}
}
