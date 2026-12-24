import { error } from '@sveltejs/kit';
import { people, personById } from '$lib/loadouts/people';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

export const entries = () => people.map(({ id }) => ({ person: id }));

export const load = ({ params }) => {
	const person = personById(params.person);
	if (!person) throw error(404, `Loadout not found: ${params.person}`);
	return { person };
};
