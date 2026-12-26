// Writes src/lib/data/observatory-derived/departed-themes.json, the themes that left Obsidian's list,
// so that their pages stay. It adds to what the file already holds, because this repository keeps only
// the newest list. The nightly update has every day's.
import fs from 'fs';
import { join } from 'path';
import { findDepartedThemes, type DepartedThemes, type ListedTheme } from '../../../themes';

const LISTS_DIR = 'src/lib/data/observatory-raw/obsidian-themes-metadata';
const OUTPUT = 'src/lib/data/observatory-derived/departed-themes.json';

const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf-8'));

const files = fs
	.readdirSync(LISTS_DIR)
	.filter((file) => /^metadata-\d{4}-\d{2}-\d{2}\.json$/.test(file))
	.sort();
if (!files.length) throw new Error(`No list of themes in ${LISTS_DIR}`);
const departed = findDepartedThemes(
	files.map((file) => read<ListedTheme[]>(join(LISTS_DIR, file))),
	read<DepartedThemes>(OUTPUT)
);
fs.writeFileSync(OUTPUT, JSON.stringify(departed, null, '\t') + '\n');
console.log(`Departed themes: ${Object.keys(departed).length}, list of ${files.at(-1)!.slice(9, 19)}`);
