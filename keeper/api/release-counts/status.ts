import * as blob from '@vercel/blob';
import { json } from '../../lib/http.js';
import { health } from '../../lib/release-counts/collect.js';
import { BlobStore } from '../../lib/release-counts/store.js';

/** For the hourly check of the site. Anyone can open it, so it never holds a count. */
export async function GET() {
	const status = process.env.GITHUB_COUNTS_STORE_ID
		? await health(new BlobStore(blob, process.env.GITHUB_COUNTS_STORE_ID))
		: { ok: false, problem: 'the storage is not set up' };
	return json(status, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
}
