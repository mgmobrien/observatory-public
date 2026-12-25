import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import encoded from './fonts/fonts.json';

let files: string[] | undefined;

/** The renderer reads fonts from files, so the ones inside the code are written out once per server */
export function fontFiles(): string[] {
	if (files) return files;
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'outline-'));
	files = Object.entries(encoded).map(([name, font]) => {
		const file = path.join(folder, `${name}.ttf`);
		fs.writeFileSync(file, Buffer.from(font, 'base64'));
		return file;
	});
	return files;
}
