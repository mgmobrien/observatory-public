/**
 * Runs a page that a stranger may have written, without trusting it.
 *
 * It lives in a frame with the sandbox attribute and without allow-same-origin, so the browser
 * treats it as a site of its own: it can't read or change anything on observatory.md. Its own
 * security policy, which comes before any of its code, stops every request except pictures and
 * fonts from us. Everything else goes through the messages below, and this file decides what they
 * may do: read our public files, and open links that the visitor clicked.
 *
 * What this can't stop is a hostile page sending out what a visitor types into it, or their network
 * address. Browsers don't apply the policy to direct connections (WebRTC). kit.js takes those away,
 * but a frame inside the page gets them back. The name of a refused site may also be looked up. So
 * the bar above every page says that a visitor made it, and /customize warns about typing.
 */
import { SITE } from '$lib/share';
import css from './kit.css?raw';
import kit from './kit.js?raw';

/** Never add allow-same-origin, allow-forms, allow-popups or allow-top-navigation */
export const SANDBOX = 'allow-scripts';

export function buildFrame(html: string, origin: string, dark: boolean): string {
	const policy = [
		"default-src 'none'",
		"script-src 'unsafe-inline'",
		"style-src 'unsafe-inline'",
		`img-src data: blob: ${origin}`,
		`font-src data: ${origin}`,
		"form-action 'none'",
		"base-uri 'none'"
	].join('; ');
	// The page can be a whole document. Browsers ignore its second doctype, html and head tags.
	return `<!doctype html><html lang="en"${dark ? ' class="dark"' : ''}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width"><style>@font-face{font-family:Geist;src:url(${origin}/fonts/Geist/geist.woff2) format("woff2");font-display:swap}${css}</style><script>${kit}</script>${html}`;
}

/** What a page may read: our public data and Markdown files, and nothing under /api */
const READABLE = [
	/^\/observatory\/[\w./%-]+\.json$/,
	/^\/categories\/[\w-]+(\/[\w-]+)?\/[\w%.-]+\.json$/,
	/^\/plugins\/[\w%.-]+\/compared\.json$/,
	/^\/(plugins|makers|categories)\/[\w%./-]+\.md$/,
	/^\/llms\.txt$/
];

/** Sites that a click may lead to, apart from our own */
const LINKED = /^(github\.com|obsidian\.md|(forum|docs|community|help|publish)\.obsidian\.md)$/;

/** Turns a path or a full observatory.md address into one on this copy of the site */
function toOwn(address: unknown, origin: string): URL | null {
	if (typeof address !== 'string') return null;
	try {
		const url = new URL(address, origin);
		if (url.origin === SITE) return new URL(origin + url.pathname + url.search + url.hash);
		return url;
	} catch {
		return null;
	}
}

/** The path to fetch, or null when a page may not read it */
export function readablePath(address: unknown, origin: string): string | null {
	const url = toOwn(address, origin);
	if (url?.origin !== origin || !READABLE.some((path) => path.test(url.pathname))) return null;
	return url.pathname;
}

/** Where a clicked link may lead, or null */
export function linkTarget(address: unknown, origin: string): { own: boolean; url: string } | null {
	const url = toOwn(address, origin);
	if (!url) return null;
	if (url.origin === origin) {
		// Browsers read "//name" as another site
		return url.pathname.startsWith('//') ? null : { own: true, url: url.pathname + url.search + url.hash };
	}
	return url.protocol === 'https:' && !url.port && !url.username && LINKED.test(url.hostname)
		? { own: false, url: url.href }
		: null;
}

const TITLE = /<title[^>]*>([^<]{1,200})/i;

/** The name of the page, as plain text */
export function titleOf(html: string): string {
	const found = TITLE.exec(html)?.[1] ?? '';
	const area = document.createElement('textarea');
	area.innerHTML = found;
	return area.value.replace(/\s+/g, ' ').trim().slice(0, 80);
}

/** How long a page may take to answer before we assume that something else is in the frame */
const ANSWER_WITHIN = 10_000;

/** Files one page may ask for in one visit, so that a mistake in a loop can't flood the site */
export const MAX_FILES = 150;

export type FrameEvent =
	| { type: 'error'; message: string }
	| { type: 'refused'; address: string }
	| { type: 'left' }
	| { type: 'open'; own: boolean; url: string; newTab: boolean };

/** Answers what the page in the frame asks for. Returns a function that stops it. */
export function serveFrame(frame: HTMLIFrameElement, tell: (event: FrameEvent) => void) {
	const files = new Map<string, Promise<{ text: string } | { error: string }>>();
	let waiting: ReturnType<typeof setTimeout> | undefined;

	// A page can move its frame to a site that our own security policy allows in frames, such as
	// YouTube. That site doesn't have kit.js, so it doesn't answer.
	function onLoad() {
		clearTimeout(waiting);
		waiting = setTimeout(() => tell({ type: 'left' }), ANSWER_WITHIN);
		frame.contentWindow?.postMessage({ here: true }, '*');
	}

	async function read(path: string): Promise<{ text: string } | { error: string }> {
		const response = await fetch(path);
		if (!response.ok) return { error: `${path} answered ${response.status}` };
		return { text: await response.text() };
	}

	async function onMessage({ source, data }: MessageEvent) {
		if (source !== frame.contentWindow || typeof data !== 'object' || data === null) return;
		if (data.here === true) clearTimeout(waiting);
		else if (data.get !== undefined) {
			const path = readablePath(data.get, location.origin);
			let answer: { text: string } | { error: string };
			if (!path) answer = { error: `A custom page can't read ${String(data.get).slice(0, 200)}` };
			else {
				if (!files.has(path) && files.size < MAX_FILES) {
					files.set(path, read(path).catch(() => ({ error: `${path} didn't load` })));
				}
				answer = (await files.get(path)) ?? { error: `A custom page can read ${MAX_FILES} files` };
			}
			// The frame has no address of its own to name here. Only public files go through.
			frame.contentWindow?.postMessage({ id: data.id, ...answer }, '*');
		} else if (data.open !== undefined) {
			// Only after a click in the frame, so that a page can't send anyone away by itself. The
			// first part also counts clicks on our own page, and those take the focus out of the frame.
			if (!navigator.userActivation?.isActive || document.activeElement !== frame) return;
			const target = linkTarget(data.open, location.origin);
			if (target) tell({ type: 'open', ...target, newTab: data.newTab === true });
			else tell({ type: 'refused', address: String(data.open).slice(0, 200) });
		} else if (typeof data.error === 'string') {
			tell({ type: 'error', message: data.error.slice(0, 500) });
		}
	}

	addEventListener('message', onMessage);
	frame.addEventListener('load', onLoad);
	return () => {
		clearTimeout(waiting);
		removeEventListener('message', onMessage);
		frame.removeEventListener('load', onLoad);
	};
}
