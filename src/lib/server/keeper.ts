/** The small program that holds the site's keys (`keeper/README.md`). Only our server uses this address. */
export const KEEPER =
	process.env.KEEPER_URL ||
	(process.env.VERCEL ? 'https://observatory-keeper.vercel.app' : 'http://localhost:5181');
