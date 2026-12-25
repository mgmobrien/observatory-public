import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { GalleryPage, SavedPage } from '../../src/lib/custom-pages/saved';
import { refuse } from './http.js';
import { deleteFiles, readFile, saveFile, updateFile } from './storage.js';

/**
 * Pages that visitors save with us, each a private file in the store. We keep the page, its days,
 * and whether it is in the gallery. Never add an address or anything else about who made it.
 * docs/custom-pages.md has the rules.
 */

/** SAVE_PAGES=off closes saving, the gallery and every saved page. Makers can still delete theirs. */
export const canSave = () => process.env.SAVE_PAGES !== 'off';

/** The site allows the same (`src/lib/custom-pages/link.ts`) */
const MAX_HTML = 300_000;
/** So that nobody can fill the store */
const DAILY_PAGES = 300;
const GALLERY_SIZE = 500;

/** Previews of the keeper use the same store as the live one */
const folder = () => (process.env.VERCEL_ENV === 'preview' ? 'preview-pages' : 'pages');
const fileOf = (id: string) => `${folder()}/saved/${id}.json`;
const galleryFile = () => `${folder()}/gallery.json`;

interface StoredPage {
	html: string;
	title: string;
	inGallery: boolean;
	reported: boolean;
	/** A fingerprint of the maker's key. We never store the key. */
	keyHash: string;
	saved: string;
	changed: string;
}

const ID = /^[a-z2-9]{8}$/;
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32, without the ones that look alike

const newId = () => Array.from(randomBytes(8), (byte) => LETTERS[byte % 32]).join('');
const today = () => new Date().toISOString().slice(0, 10);
const hash = (key: string) => createHash('sha256').update(key).digest('hex');

/** The name of the page. Only ever shown as text. */
function titleOf(html: string): string {
	const found = /<title[^>]*>([^<]{1,200})/i.exec(html)?.[1] ?? '';
	const plain = found
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&amp;/g, '&');
	return plain.replace(/\s+/g, ' ').trim().slice(0, 80) || 'A page without a name';
}

/** What is wrong with a page someone wants to save, or null */
export function problemWith(html: unknown): string | null {
	if (typeof html !== 'string' || !html.includes('<')) return 'Send JSON with an "html" string';
	if (html.length > MAX_HTML) return `Keep the page under ${MAX_HTML.toLocaleString('en-US')} characters`;
	return null;
}

const read = async (id: string) => (ID.test(id) ? readFile<StoredPage>(fileOf(id)) : null);

export async function getPage(id: string): Promise<SavedPage | null> {
	const page = await read(id);
	if (!page) return null;
	const { html, title, inGallery, reported, saved } = page;
	return { id, html, title, inGallery, reported, isNew: saved === today() };
}

/**
 * Makes the gallery's list match one page. Two changes can happen at once, so it looks again
 * afterwards: whichever finishes last leaves the list right.
 */
async function matchGallery(id: string) {
	const state = (page: StoredPage | null) => (page?.inGallery && !page.reported ? page.title : null);
	const first = await read(id);
	const date = first?.saved ?? today();
	let title = state(first);
	for (let attempt = 0; attempt < 5; attempt++) {
		await updateFile<GalleryPage[]>(galleryFile(), (before) => {
			const pages = before ?? [];
			if (title === null) return pages.filter((page) => page.id !== id);
			const place = pages.findIndex((page) => page.id === id);
			if (place >= 0) return pages.with(place, { ...pages[place], title });
			// By the day it was saved, so that an old page can't get back to the top by leaving and returning
			const older = pages.findIndex((page) => page.date <= date);
			return pages.toSpliced(older < 0 ? pages.length : older, 0, { id, title, date }).slice(0, GALLERY_SIZE);
		});
		const now = state(await read(id));
		if (now === title) return;
		title = now;
	}
}

/** For when the page itself is done, and an error would make its maker think that it isn't */
const tryMatchGallery = (id: string) =>
	matchGallery(id).catch((err) =>
		console.error('Could not update the gallery:', err instanceof Error ? err.name : 'unknown error')
	);

export const getGallery = async () => (await readFile<GalleryPage[]>(galleryFile())) ?? [];

/** Saves a new page. Null when too many were saved today. */
export async function savePage(html: string, inGallery: boolean) {
	let count = 0;
	await updateFile<number>(`${folder()}/counts/${today()}.json`, (before) => (count = (before ?? 0) + 1), {
		keepDays: 2
	});
	if (count > DAILY_PAGES) return null;

	const id = newId();
	const key = randomBytes(18).toString('base64url');
	const page: StoredPage = {
		html,
		title: titleOf(html),
		inGallery,
		reported: false,
		keyHash: hash(key),
		saved: today(),
		changed: today()
	};
	await saveFile(fileOf(id), page);
	if (inGallery) await tryMatchGallery(id);
	return { id, key };
}

export type Change = { html?: string; inGallery?: boolean };

const fits = (page: StoredPage | null, key: string) =>
	!!page && timingSafeEqual(Buffer.from(page.keyHash), Buffer.from(hash(key)));

export const isMaker = async (id: string, key: string) => fits(await read(id), key);

class Gone extends Error {}

/** Changes a page that exists. False if it is gone, also when it is deleted at the same moment. */
async function update(id: string, change: (page: StoredPage) => StoredPage): Promise<boolean> {
	if (!ID.test(id)) return false;
	try {
		await updateFile<StoredPage>(fileOf(id), (page) => {
			if (!page) throw new Gone();
			return change(page);
		});
	} catch (err) {
		if (err instanceof Gone) return false;
		throw err;
	}
	// Its maker hears about a problem here, and can do the same again
	await matchGallery(id);
	return true;
}

/** False when there is no such page or the key is wrong. Callers don't say which. */
export async function changePage(id: string, key: string, change: Change | 'delete'): Promise<boolean> {
	if (!(await isMaker(id, key))) return false;
	if (change === 'delete') {
		// Out of the gallery first: once the page is gone, its maker couldn't try again
		if (!(await update(id, (page) => ({ ...page, inGallery: false })))) return false;
		await deleteFiles([fileOf(id)]);
		// Someone may have put it back at the same moment
		await tryMatchGallery(id);
		return true;
	}
	const { html, inGallery } = change;
	return update(id, (page) => ({
		...page,
		...(html === undefined ? {} : { html, title: titleOf(html), changed: today() }),
		...(inGallery === undefined ? {} : { inGallery })
	}));
}

/** Takes a page out of the gallery and puts a question in front of it. Changing it doesn't undo that. */
export const reportPage = (id: string) => update(id, (page) => ({ ...page, reported: true }));

/** For a change that stopped halfway. Doing it again is safe. */
export function unfinished(err: unknown) {
	console.error('Could not change a page:', err instanceof Error ? err.name : 'unknown error');
	return refuse(503, "That didn't work, so please try again.");
}
