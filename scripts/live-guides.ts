// Helps an agent keep the paragraph of a live guide current, and keeps numbers out of its hands.
//
//   npx tsx scripts/live-guides.ts facts           what the counts say, and whether a new paragraph is due
//   npx tsx scripts/live-guides.ts save note.txt   checks the paragraph and saves it
//
// A paragraph names a category as [[ai-assistance]] and a number as {{ai-assistance.from}}, `.to` or
// `.times`. Needs `npm run generate:pages` first. docs/short-guides.md has the rules for the words.
import fs from 'fs';
import type { GrowthWeeks } from '../src/lib/category-growth';
import { basisOf, categoryRows, currentNote, fillLiveNote, LIVE_GUIDE, type LiveNote } from '../src/lib/guides/live';
import type { CategoriesPageData } from '../src/lib/page-data';

const PAGES = 'static/observatory/page-data';
const NOTES = 'src/lib/guides/live-notes.json';
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf-8'));

const { growth } = read<CategoriesPageData>(`${PAGES}/categories.json`);
const rows = categoryRows(growth, read<GrowthWeeks>(`${PAGES}/periods/category-growth.json`));
const notes = read<Record<string, LiveNote>>(NOTES);

const [command, file] = process.argv.slice(2);
if (command === 'facts') {
	const due = currentNote(notes[LIVE_GUIDE], rows, growth.end) === null;
	console.log(JSON.stringify({ guide: LIVE_GUIDE, due, end: growth.end, rows }, null, '\t'));
} else if (command === 'save' && file) {
	const text = fs.readFileSync(file, 'utf-8').trim();
	console.log(fillLiveNote(text, rows));
	notes[LIVE_GUIDE] = { end: growth.end, basis: basisOf(rows), text };
	fs.writeFileSync(NOTES, `${JSON.stringify(notes, null, '\t')}\n`);
} else {
	console.error('Use "facts" or "save note.txt"');
	process.exit(1);
}
