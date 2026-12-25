import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type * as VercelBlob from '@vercel/blob';

export interface Store {
	get(path: string): Promise<Buffer | null>;
	getJson<T>(path: string): Promise<T | null>;
	/** Refuses to write over an existing file unless `replace` is set. */
	put(path: string, bytes: Buffer | string, options?: { replace?: boolean }): Promise<void>;
	list(prefix: string): Promise<string[]>;
}

const json = async <T>(store: Store, path: string): Promise<T | null> => {
	const bytes = await store.get(path);
	return bytes ? JSON.parse(bytes.toString()) : null;
};

/** A folder on this computer. */
export class FolderStore implements Store {
	constructor(readonly root: string) {}

	async get(path: string) {
		try {
			return await readFile(join(this.root, path));
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
			throw error;
		}
	}
	getJson<T>(path: string): Promise<T | null> {
		return json<T>(this, path);
	}
	async put(path: string, bytes: Buffer | string, { replace = false } = {}) {
		const target = join(this.root, path);
		await mkdir(dirname(target), { recursive: true });
		if (!replace) {
			await writeFile(target, bytes, { flag: 'wx' });
			return;
		}
		await writeFile(`${target}.new`, bytes);
		await rename(`${target}.new`, target);
	}
	async list(prefix: string) {
		try {
			return (await readdir(join(this.root, prefix))).sort().map((name) => prefix + name);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
			throw error;
		}
	}
}

/** The private Vercel Blob store. */
export class BlobStore implements Store {
	constructor(
		private blob: Pick<typeof VercelBlob, 'get' | 'put' | 'list'>,
		private storeId: string
	) {}

	async get(path: string) {
		const found = await this.blob.get(path, {
			access: 'private',
			useCache: false,
			storeId: this.storeId
		});
		if (!found) return null;
		return Buffer.from(await new Response(found.stream).arrayBuffer());
	}
	getJson<T>(path: string): Promise<T | null> {
		return json<T>(this, path);
	}
	async put(path: string, bytes: Buffer | string, { replace = false } = {}) {
		await this.blob.put(path, bytes, {
			access: 'private',
			storeId: this.storeId,
			addRandomSuffix: false,
			allowOverwrite: replace,
			contentType: path.endsWith('.gz') ? 'application/gzip' : 'application/json'
		});
	}
	async list(prefix: string) {
		const paths: string[] = [];
		let cursor: string | undefined;
		do {
			const page: VercelBlob.ListBlobResult = await this.blob.list({
				prefix,
				cursor,
				storeId: this.storeId
			});
			paths.push(...page.blobs.map((b) => b.pathname));
			cursor = page.hasMore ? page.cursor : undefined;
		} while (cursor);
		return paths.sort();
	}
}
