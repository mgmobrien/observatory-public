import { isHttpError, redirect } from '@sveltejs/kit';
import { gone, vaults } from '$lib/data/observatory-derived/shared-vaults.json';
import { loadVault } from '$lib/server/page-data';
import { isGone, type VaultFound } from '$lib/shared-vaults';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, except for the addresses of vaults that are gone
export const prerender = 'auto';

export const entries: EntryGenerator = () =>
	Object.entries(vaults as Record<string, VaultFound>)
		.filter(([, vault]) => !isGone(vault) && vault.plugins.length)
		.map(([vault]) => ({ vault }));

export const load = (async ({ fetch, params }) => {
	try {
		return await loadVault(fetch, params.vault);
	} catch (err) {
		if (isHttpError(err, 404) && ((gone as string[]).includes(params.vault) || params.vault in vaults))
			throw redirect(308, '/loadouts');
		throw err;
	}
}) satisfies PageServerLoad;
