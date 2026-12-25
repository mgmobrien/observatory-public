/**
 * The site's logo: an observatory dome with its slit, drawn on the same 24 by 24 grid and with the
 * same lines as the Lucide icons around it. static/favicon.* are drawn from the same paths, by
 * scripts/draw-favicons.mjs.
 */
export const DOME = [
	// Dome, wall and ground, in the proportions of the big dome at Palomar
	'M2 15a10 10 0 0 1 20 0v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z',
	// The line the dome turns on
	'M2 15h20',
	// The two edges of the slit, turned a little to the side
	'M10.9 5.06C9.4 8 8.8 11.3 8.9 15',
	'M16.3 5.97C14.7 8.5 14 11.5 14.1 15'
];
