// Helps an agent write the weekly notes on subcategory pages, and keeps numbers out of its hands.
//
//   npx tsx scripts/subcategory-notes.ts facts [id...]   what happened, for subcategories worth a note
//   npx tsx scripts/subcategory-notes.ts save notes.json  checks { "home-pages": "text", … } and saves it
//
// A note names a plugin as [[plugin-id]] and a number as {{plugin-id.week}}. `save` fills the numbers
// in from the counts and refuses a note that holds any number of its own. Needs `npm run
// generate:pages` first. docs/subcategory-pages.md has the rules for the words.
import fs from 'fs';
import { join } from 'path';
import { formatCount, formatDate } from '../src/lib/downloads/axis';
import { fillNote, isEventful, type NoteFacts } from '../src/lib/subcategory-notes';
import type { SubcategoryPageData, SubcategoryText } from '../src/lib/subcategory-page';

const PAGES = 'static/observatory/page-data/subcategories';
const TEXTS = 'src/lib/data/subcategory-texts';
const PLUGINS_IN_FACTS = 12;

const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf-8'));
const page = (id: string) => read<SubcategoryPageData>(join(PAGES, `${id}.json`));

function facts({
	subcategory,
	dataDate,
	plugins,
	news,
	week,
	count
}: SubcategoryPageData): NoteFacts {
	return {
		id: subcategory.id,
		name: subcategory.name,
		weekTo: dataDate,
		downloads: week,
		count,
		news: news.map(({ text }) =>
			text.map((part) => (typeof part === 'string' ? part : `[[${part.id}]]`)).join('')
		),
		plugins: plugins
			.filter(({ id }, i) => i < PLUGINS_IN_FACTS || news.some((item) => item.id === id))
			.map(({ id, name, description, weeks, since, version }) => ({
				id,
				name,
				description,
				weeks: weeks.slice(-13),
				since,
				version
			}))
	};
}

const [command, ...args] = process.argv.slice(2);
if (command === 'facts') {
	const ids = args.length ? args : fs.readdirSync(PAGES).map((file) => file.slice(0, -5));
	const pages = ids.map(page).filter((data) => args.length || isEventful(data));
	console.log(JSON.stringify(pages.map(facts), null, '\t'));
} else if (command === 'save') {
	const notes = read<Record<string, string>>(args[0]);
	const mistakes: string[] = [];
	const filled = Object.entries(notes).flatMap(([id, note]) => {
		const data = page(id);
		try {
			const text = fillNote(note, data, formatCount, (date) =>
				formatDate(date, { month: 'long', day: 'numeric' })
			);
			return [{ id, end: data.dataDate, text }];
		} catch (error) {
			mistakes.push(`${id}: ${(error as Error).message}`);
			return [];
		}
	});
	if (mistakes.length) {
		console.error(`Nothing was saved.\n${mistakes.join('\n')}`);
		process.exit(1);
	}
	for (const { id, end, text } of filled) {
		const file = join(TEXTS, `${id}.json`);
		const written = fs.existsSync(file) ? read<SubcategoryText>(file) : {};
		fs.writeFileSync(file, `${JSON.stringify({ ...written, note: { end, text } }, null, '\t')}\n`);
	}
	console.log(`Saved ${filled.length} notes`);
} else {
	console.error('Use "facts [id...]" or "save notes.json"');
	process.exit(1);
}
