import { expect, test } from '@playwright/test';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { compress, formatFor } from '../src/lib/server/compress';

const page = '<!doctype html><p>Größe</p>'.repeat(500);
const respond = (accepted?: string, headers = {}) =>
	compress(
		new Request('http://localhost/', { headers: accepted ? { 'accept-encoding': accepted } : {} }),
		new Response(page, { status: 200, headers: { 'content-type': 'text/html', etag: '"a"', ...headers } })
	);

test('A page is sent in a format that the visitor can read', () => {
	expect(formatFor('gzip, deflate, br, zstd')).toBe('br');
	expect(formatFor('gzip;q=1.0, br;q=0')).toBe('gzip');
	expect(formatFor('GZIP')).toBe('gzip');
	expect(formatFor('deflate')).toBeUndefined();
	expect(formatFor('identity')).toBeUndefined();
	expect(formatFor(null)).toBeUndefined();
});

test('A smaller page unpacks to the same page', async () => {
	const br = await respond('br');
	const packed = Buffer.from(await br.arrayBuffer());
	expect(br.headers.get('content-encoding')).toBe('br');
	expect(br.headers.get('content-length')).toBe(String(packed.length));
	expect(br.headers.get('etag')).toBe('"a"');
	// It would make the network keep a copy per spelling of the header
	expect(br.headers.has('vary')).toBe(false);
	expect(packed.length).toBeLessThan(page.length / 10);
	expect(brotliDecompressSync(packed).toString()).toBe(page);

	const gz = await respond('gzip');
	expect(gunzipSync(Buffer.from(await gz.arrayBuffer())).toString()).toBe(page);
});

test('A page stays as it is for someone who reads no smaller format', async () => {
	const plain = await respond();
	expect(plain.headers.has('content-encoding')).toBe(false);
	expect(await plain.text()).toBe(page);
	expect((await respond('br', { 'content-encoding': 'gzip' })).headers.get('content-encoding')).toBe('gzip');
});
