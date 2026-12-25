import { error } from '@sveltejs/kit';
import { PAGES_API, type SavedPage } from '$lib/custom-pages/saved';
import { KEEPER } from './keeper';

/**
 * The keeper (`keeper/`) keeps the pages that visitors save, and answers /api/pages.
 * docs/custom-pages.md has the rules.
 */

/** SAVE_PAGES=off hides what the site says about saving. The keeper has the same setting, which closes it. */
export const canSave = () => process.env.SAVE_PAGES !== 'off';

/** A saved page, or null if there is none */
export async function getPage(id: string): Promise<SavedPage | null> {
	const response = await fetch(`${KEEPER}${PAGES_API}/${encodeURIComponent(id)}`, {
		signal: AbortSignal.timeout(10_000)
	}).catch(() => null);
	if (response?.status === 404) return null;
	if (!response?.ok) throw error(503, 'We could not open this page, so please try again in a moment.');
	return response.json();
}
