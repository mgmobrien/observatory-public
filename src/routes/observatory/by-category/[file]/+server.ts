import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** The large files of each category's history were replaced by smaller ones with the same names. */
export const GET: RequestHandler = ({ params }) =>
	redirect(308, `/observatory/plugin-history/${encodeURIComponent(params.file)}`);
