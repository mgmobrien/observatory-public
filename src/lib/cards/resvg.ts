/** Trial: the same renderer as WebAssembly, which runs on Cloudflare too. */
import { Resvg, initWasm, type ResvgRenderOptions } from '@resvg/resvg-wasm';
import encoded from './fonts/fonts.json';

let ready: Promise<void> | undefined;
let buffers: Uint8Array[] | undefined;

export function prepareRenderer(): Promise<void> {
	ready ??= import('@resvg/resvg-wasm/index_bg.wasm').then((wasm) => initWasm(wasm.default));
	return ready;
}

export function open(svg: string, options: ResvgRenderOptions = {}): Resvg {
	buffers ??= Object.values(encoded).map((font) => Uint8Array.from(atob(font as string), (c) => c.charCodeAt(0)));
	return new Resvg(svg, { ...options, font: { loadSystemFonts: false, fontBuffers: buffers, defaultFontFamily: 'Geist' } });
}
