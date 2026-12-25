import { canSave } from '$lib/server/saved-pages';

export const prerender = true;

export const load = () => ({ canSave: canSave() });
