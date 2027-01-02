import { BlobNotFoundError, del, get, head, list, put } from '@vercel/blob';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import fs from 'fs/promises';
import { dirname, join } from 'path';

/**
 * Private files in Vercel Blob. For development and tests, REQUESTS_DIR names a local folder to
 * use instead.
 */
const folder = () => process.env.REQUESTS_DIR;

/** With `keepDays`, the storage deletes the file itself after that many days */
export async function saveFile(
	path: string,
	contents: unknown,
	{ keepDays }: { keepDays?: number } = {}
) {
	const text = JSON.stringify(contents);
	if (folder()) {
		const file = join(folder()!, path);
		await fs.mkdir(dirname(file), { recursive: true });
		await fs.writeFile(file, text);
		return;
	}
	await put(path, text, {
		access: 'private',
		contentType: 'application/json',
		allowOverwrite: true,
		...(keepDays ? { ttlDays: keepDays } : {})
	});
}

const ATTEMPTS = 6;

/**
 * Changes one file that several requests may write at once. If another request got in between,
 * it starts again from what that one saved. When `change` throws, nothing is written.
 */
export async function updateFile<T>(
	path: string,
	change: (contents: T | null) => T,
	{ keepDays }: { keepDays?: number } = {}
) {
	if (folder()) {
		const file = join(folder()!, path);
		mkdirSync(dirname(file), { recursive: true });
		const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf-8')) : null;
		// In one step, so that nobody reads half a file
		writeFileSync(`${file}.new`, JSON.stringify(change(before)));
		renameSync(`${file}.new`, file);
		return;
	}
	for (let attempt = 1; ; attempt++) {
		const etag = await head(path).then(
			(file) => file.etag,
			(err) => {
				if (err instanceof BlobNotFoundError) return null;
				throw err;
			}
		);
		const text = JSON.stringify(change(etag ? await readFile<T>(path) : null));
		try {
			await put(path, text, {
				access: 'private',
				contentType: 'application/json',
				...(keepDays ? { ttlDays: keepDays } : {}),
				// Fails if the file changed, or appeared, since we looked
				...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false })
			});
			return;
		} catch (err) {
			if (attempt === ATTEMPTS) throw err;
			await new Promise((resolve) => setTimeout(resolve, Math.random() * 100 * attempt));
		}
	}
}

export async function listFiles(prefix: string): Promise<string[]> {
	if (folder()) {
		const names = await fs.readdir(join(folder()!, prefix), { recursive: true }).catch(() => []);
		return names.filter((name) => name.endsWith('.json')).map((name) => join(prefix, name));
	}
	const paths: string[] = [];
	let cursor: string | undefined;
	do {
		const page = await list({ prefix, cursor });
		paths.push(...page.blobs.map(({ pathname }) => pathname));
		cursor = page.cursor;
	} while (cursor);
	return paths;
}

/** The contents, or null if the file is gone */
export async function readFile<T>(path: string): Promise<T | null> {
	if (folder()) {
		const text = await fs.readFile(join(folder()!, path), 'utf-8').catch(() => null);
		return text && JSON.parse(text);
	}
	const file = await get(path, { access: 'private', useCache: false });
	return file?.stream ? new Response(file.stream).json() : null;
}

/** Null for a damaged file too, so that one can't hide the others. Other errors still stop everything. */
export const readIfWhole = <T>(path: string) =>
	readFile<T>(path).catch((err) => {
		if (err instanceof SyntaxError) return null;
		throw err;
	});

export async function deleteFiles(paths: string[]) {
	if (!paths.length) return;
	if (folder())
		await Promise.all(paths.map((path) => fs.rm(join(folder()!, path), { force: true })));
	else await del(paths);
}
