import { SITE, dataDate } from './site.js';
import { listFiles, readFile, saveFile } from './storage.js';

/**
 * Keeps our own data files as they were on a day, once someone froze a chart that day. The rules
 * are in docs/sharing.md. Every request comes from the site and so from one address, which is why
 * the limits here count files and not visitors.
 */
const FOLDER = 'frozen-charts';
/** The largest file behind a chart, `departed-plugins.json`, has 2 MB. A Vercel function can't send more than 4.5 MB. */
const MAX_LENGTH = 4_000_000;
/** So that nobody can fill the store */
const DAILY_FILES = 2000;

export const isDay = (day: string) => /^\d{4}-\d\d-\d\d$/.test(day);

/** Plain names only, so that a path can't lead out of the folder, to another host or to a page */
export const isOurFile = (path: string) =>
	path.length <= 200 && /^\/observatory(\/[\w-]+(\.[\w-]+)*)+\.json$/.test(path);

type Kept = { contents: unknown } | { refused: [status: number, message: string] };

/** The file of that day. Saves it first if nobody has yet and the day is the one our data goes up to. */
export async function keepDay(day: string, path: string): Promise<Kept> {
	const place = `${FOLDER}/${day}${path}`;
	const saved = await readFile<unknown>(place);
	if (saved !== null) return { contents: saved };

	const gone: Kept = { refused: [409, 'Nobody froze this on that day'] };
	if ((await dataDate()) !== day) return gone;
	const response = await fetch(SITE + path, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
	if (response.status === 404) return { refused: [404, 'There is no such file'] };
	if (!response.ok) throw new Error(`The site answered ${response.status}`);
	const text = await response.text();
	if (text.length > MAX_LENGTH) return { refused: [400, 'This file is too large to keep'] };
	const contents: unknown = JSON.parse(text);
	// A new day may have been published in between, and its numbers must never be saved as the old one's
	if ((await dataDate()) !== day) return gone;

	if ((await listFiles(`${FOLDER}/${day}/`)).length >= DAILY_FILES)
		return { refused: [429, 'Too many charts were frozen today'] };
	await saveFile(place, contents);
	return { contents };
}
