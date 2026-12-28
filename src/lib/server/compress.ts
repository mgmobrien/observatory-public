import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

const brotli = promisify(brotliCompress);
const zip = promisify(gzip);

/** The smaller format that a browser or crawler says it can read, if any */
export function formatFor(accepted: string | null): 'br' | 'gzip' | undefined {
	const readable = (accepted ?? '')
		.toLowerCase()
		.split(',')
		.map((entry) => entry.trim())
		.filter((entry) => !/;\s*q=0(\.0*)?$/.test(entry))
		.map((entry) => entry.split(';')[0].trim());
	return (['br', 'gzip'] as const).find((format) => readable.includes(format));
}

/**
 * Makes a finished page smaller before it leaves the server. The host charges for every byte
 * between the server and its network, and its own compression on that way is light: a plugin page
 * took about twice the bytes. The network keeps a copy per Accept-Encoding, so nobody gets a
 * format they can't read.
 */
export async function compress(request: Request, response: Response): Promise<Response> {
	const format = formatFor(request.headers.get('accept-encoding'));
	if (!format || !response.body || response.headers.has('content-encoding')) return response;

	const page = Buffer.from(await response.arrayBuffer());
	const smaller =
		format === 'br'
			? await brotli(page, {
					params: {
						// Higher levels take much longer and save little
						[constants.BROTLI_PARAM_QUALITY]: 4,
						[constants.BROTLI_PARAM_SIZE_HINT]: page.length
					}
				})
			: await zip(page, { level: 5 });

	const headers = new Headers(response.headers);
	headers.set('content-encoding', format);
	headers.set('content-length', String(smaller.length));
	headers.append('vary', 'Accept-Encoding');
	return new Response(new Uint8Array(smaller), {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}
