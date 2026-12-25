import { readdirSync } from 'node:fs';

// Built once per deploy, so nobody waits for the server
export const prerender = true;

/** The history files, one for each category, which exist before the site is built */
export const load = () => ({
	historyPaths: readdirSync('static/observatory/plugin-history')
		.sort()
		.map((file) => `/observatory/plugin-history/${file}`)
});
