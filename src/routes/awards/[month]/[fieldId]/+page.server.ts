import { isHttpError, redirect } from '@sveltejs/kit';
import { loadAward, loadAwardMonth } from '$lib/server/page-data';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, fetch }) => {
	const { month, fieldId } = params;
	const data = await loadAward(fetch, month, fieldId).catch(async (err) => {
		if (!isHttpError(err, 404)) throw err;
		// An award that was taken back, or a field that gave none: the month's page has the others
		const { awards } = await loadAwardMonth(fetch, month);
		if (awards.length) redirect(307, `/awards/${month}`);
		throw err;
	});
	// Only the pictures of an award need these
	const { downloads: _, ...award } = data.award;
	return { ...data, award };
}) satisfies PageServerLoad;
