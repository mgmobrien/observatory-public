import { error } from '@sveltejs/kit';
import { canSave, getPage } from '$lib/server/saved-pages';

export const load = async ({ params, setHeaders }) => {
	if (!canSave()) throw error(404, 'Saved pages are closed right now');
	const saved = await getPage(params.id);
	if (!saved) throw error(404, 'This page was deleted, or the link is wrong');
	// A change must show at once
	setHeaders({ 'Cache-Control': 'no-store' });
	return { saved };
};
