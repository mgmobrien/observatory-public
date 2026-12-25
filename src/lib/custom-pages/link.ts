/**
 * A page that a visitor or their agent made, kept in the address itself.
 *
 * The whole HTML file travels after the "#", which browsers never send to a server, so nothing is
 * stored and nobody but the people who have the link can open it. gzip carries a checksum, so a
 * link that was cut short or mistyped fails instead of opening a broken page.
 *
 * Links like these sit in people's bookmarks: never change how "#page=" is read. If the format has
 * to change, give the new one another name.
 */
export const PREFIX = '#page=';

/** Characters of HTML in one page. Also stops a tiny link from unpacking into something enormous. */
export const MAX_HTML = 300_000;

export const isPageLink = (hash: string) => hash.startsWith(PREFIX);

export async function writePage(html: string): Promise<string> {
	const packed = new Blob([html]).stream().pipeThrough(new CompressionStream('gzip'));
	const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
	let text = '';
	for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return PREFIX + btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The HTML in a link. Throws when the link is damaged or the page is too large. */
export async function readPage(hash: string): Promise<string> {
	const packed = decodeURIComponent(hash.slice(PREFIX.length)).replace(/-/g, '+').replace(/_/g, '/');
	const bytes = Uint8Array.from(atob(packed), (char) => char.charCodeAt(0));
	const reader = new Blob([bytes])
		.stream()
		.pipeThrough(new DecompressionStream('gzip'))
		.pipeThrough(new TextDecoderStream())
		.getReader();
	let html = '';
	for (;;) {
		const { done, value } = await reader.read();
		if (done) return html;
		html += value;
		if (html.length > MAX_HTML) {
			await reader.cancel();
			throw new Error('The page is too large');
		}
	}
}
