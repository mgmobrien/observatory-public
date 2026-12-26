import { redirect } from '@sveltejs/kit';

// The list is on /loadouts
export const GET = () => {
	throw redirect(308, '/loadouts');
};
