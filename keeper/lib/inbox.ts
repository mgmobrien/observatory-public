import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile, saveFile } from './storage.js';

/**
 * A link that lets a browser of ours make its own key to /inbox, until the day it ends. This is the
 * SHA-256 of the 32 random bytes in the link, so nobody can get them from here. For a new link, put
 * the hash of new ones here. The tests bring their own.
 */
const SETUP = process.env.INBOX_SETUP_HASH
	? { hash: process.env.INBOX_SETUP_HASH, until: '9999-12-31' }
	: {
			hash: 'aabdf5935759f956bdd796a55cb1fbe7bb7e1e0c13e44b4c72eeaa337ec1b56e',
			until: '2027-01-09'
		};

/** One small file for each key, named after its hash. Without the file, the key is worth nothing. */
const KEYS = 'inbox-keys/';

const today = () => new Date().toISOString().slice(0, 10);
const sha256 = (text: string) => createHash('sha256').update(text).digest();

export function maySetUp(code: unknown, { hash, until } = SETUP, date = today()) {
	return (
		typeof code === 'string' && date <= until && timingSafeEqual(sha256(code), Buffer.from(hash, 'hex'))
	);
}

/** The browser sends only the hash of the key it made, so the key itself never leaves it here */
export const isHash = (hash: unknown): hash is string =>
	typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash);

export const saveKey = (hash: string) => saveFile(`${KEYS}${hash}.json`, { date: today() });

/** Whether a request may read what visitors wrote. The key never goes in an address, which the host records. */
export async function mayRead(request: Request) {
	const key = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
	return !!key && !!(await readFile(`${KEYS}${sha256(key).toString('hex')}.json`));
}
