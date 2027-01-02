import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * The SHA-256 of the one key that may read what visitors wrote. The key is 32 random bytes that only
 * our own computer holds, so nobody can get it from here. To lock the
 * old key out, put the hash of a new one here. The tests bring their own.
 */
const KEY_HASH = process.env.INBOX_KEY_HASH || 'efb639c8bb60c0b15ad3405771cc0cec402ba7746d7af2446620134fd3240e05';

/** Whether a request may read what visitors wrote. The key never goes in an address, which the host records. */
export function mayRead(request: Request) {
	const key = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
	if (!key) return false;
	return timingSafeEqual(createHash('sha256').update(key).digest(), Buffer.from(KEY_HASH, 'hex'));
}
