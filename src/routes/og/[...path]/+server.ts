/** The picture that a chat app shows for a link: /og<page>.png, or /og<page>/chart/<chart>.png */
import { error } from '@sveltejs/kit';
import { respondWithPicture } from '$lib/cards/render';
import { readChartPath, readChoice } from '$lib/share';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, url, fetch }) => {
	if (!params.path.endsWith('.png')) throw error(404, 'Not found');
	// The homepage is /og/home.png, because a file needs a name
	const path = `/${params.path.slice(0, -4)}`.replace(/^\/home(?=\/|$)/, '') || '/';
	const asked = readChartPath(path);
	return asked
		? respondWithPicture(fetch, asked.page, asked.chart, readChoice(url.searchParams))
		: respondWithPicture(fetch, path);
};
