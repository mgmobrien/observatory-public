import * as blob from '@vercel/blob';
import { isFromSchedule, json, refuse } from '../../lib/http.js';
import { collect } from '../../lib/release-counts/collect.js';
import { BlobStore } from '../../lib/release-counts/store.js';

export const config = { maxDuration: 800 };

/**
 * Vercel's schedule calls this three times an hour. The first call after midnight UTC
 * starts the day's count, the next ones finish it, and the rest find nothing to do.
 */
export async function GET(request: Request) {
	if (!isFromSchedule(request)) return refuse(401, 'Only the schedule may start this');
	if (!process.env.RELEASES_GITHUB_TOKEN || !process.env.GITHUB_COUNTS_STORE_ID) {
		console.error('RELEASES_GITHUB_TOKEN or GITHUB_COUNTS_STORE_ID is not set');
		return refuse(503, 'Not set up yet');
	}
	const { default: seed } = await import('../../lib/release-counts/seed.json', {
		with: { type: 'json' }
	});
	const { day, complete } = await collect({
		store: new BlobStore(blob, process.env.GITHUB_COUNTS_STORE_ID),
		token: process.env.RELEASES_GITHUB_TOKEN,
		seed: seed.repos,
		hints: seed.hints
	});
	return json({ day, complete });
}
