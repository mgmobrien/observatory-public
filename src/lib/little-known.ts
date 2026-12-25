// Which plugins a click on the moon can lead to. People picked them by reading what each one does
// (src/lib/data/little-known-plugins.json), and the numbers decide every night which still belong.

/** Downloads count updates again, so this is well under what a widely used plugin has */
const MOST_DOWNLOADS = 20_000;
const FEWEST_STARS = 50;
/** This many times the stars that are usual for its number of downloads */
const FEWEST_TIMES = 1.5;
/** The usual number is the middle one among this many plugins with fewer downloads and as many with more */
const NEIGHBORS = 100;
/** A usual number of 0 or 1 would make anything look loved */
const LOWEST_USUAL = 3;
const YEAR = 365 * 24 * 60 * 60 * 1000;

export interface Candidate {
	id: string;
	downloads: number;
	stars?: number;
	archived?: boolean;
	/** Milliseconds, of the last version or change by a person */
	updated: number;
}

/** What the plugin's page says about a pick */
export interface LittleKnown {
	id: string;
	stars: number;
	/** What plugins with about as many downloads usually have */
	usual: number;
}

export function littleKnown(all: Candidate[], picked: string[], today: number): LittleKnown[] {
	const known = all
		.filter((plugin): plugin is Candidate & { stars: number } => plugin.stars !== undefined && plugin.downloads > 0)
		.sort((a, b) => a.downloads - b.downloads);
	const places = new Map(known.map(({ id }, place) => [id, place]));
	return picked.flatMap((id) => {
		const place = places.get(id);
		if (place === undefined) return [];
		const { downloads, stars, archived, updated } = known[place];
		const near = known
			.slice(Math.max(0, place - NEIGHBORS), place + NEIGHBORS + 1)
			.map((plugin) => plugin.stars)
			.sort((a, b) => a - b);
		const usual = near[near.length >> 1];
		const belongs =
			!archived &&
			downloads <= MOST_DOWNLOADS &&
			stars >= FEWEST_STARS &&
			stars >= FEWEST_TIMES * Math.max(LOWEST_USUAL, usual) &&
			today - updated < YEAR;
		return belongs ? [{ id, stars, usual }] : [];
	});
}
