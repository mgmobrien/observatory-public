// src/lib/utils/observatory-data-processing/processing/process-awards.ts
// Saves who won each month's awards, a few days after the month is over. A saved month is never
// written again: badges in other people's READMEs link to it. See docs/awards.md.
import fs from 'fs';
import { join } from 'path';
import { AWARD_JOBS } from '../../../award-jobs';
import { downloadsIn, finishedMonths, judge, type Award, type Contender } from '../../../awards';
import { decodeDownloads, type PluginHistoryFile } from '../../plugin-history';

const DERIVED_DIR = join(process.cwd(), 'src/lib/data/observatory-derived');
const SITE_DIR = join(process.cwd(), 'static/observatory');
const OUTPUT_DIR = join(DERIVED_DIR, 'awards');
/** With fewer plugins counted than this, the month's counts have a hole that may still be filled */
const MIN_SHARE_COUNTED = 0.8;

const readJson = <T>(path: string): T => JSON.parse(fs.readFileSync(path, 'utf-8'));

// Blocked plugins and those that left Obsidian's list are not in the directory
const { plugins } = readJson<{
	plugins: Array<{ id: string; name: string; category: string; alsoIn: string[]; subcategories: string[] }>;
}>(join(SITE_DIR, 'plugin-directory.json'));
const { categories } = readJson<{ categories: Array<{ id: string; name: string }> }>(
	join(SITE_DIR, 'category-metrics.json')
);
const subcategories = readJson<Array<{ id: string; name: string; category: string }>>(
	join(DERIVED_DIR, 'categories/subcategories.json')
);

const histories = new Map(
	categories.flatMap(({ id }) => {
		const file = join(SITE_DIR, `plugin-history/${id}.json`);
		return fs.existsSync(file) ? [[id, readJson<PluginHistoryFile>(file)] as const] : [];
	})
);
const dataDate = [...histories.values()].map(({ dates }) => dates.at(-1)!).sort().at(-1)!;

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
const due = finishedMonths(dataDate).filter((month) => !fs.existsSync(join(OUTPUT_DIR, `${month}.json`)));

/** Saved for good, so a new category without words stops here instead of getting an odd badge */
function jobOf(id: string): string {
	if (!AWARD_JOBS[id]) throw new Error(`${id} has no words for its badge in src/lib/award-jobs.ts`);
	return AWARD_JOBS[id];
}

if (due.length) {
	const categoryNames = new Map(categories.map(({ id, name }) => [id, name]));
	const fields: Array<Pick<Award, 'id' | 'name' | 'job' | 'category'>> = [
		...categories.map(({ id, name }) => ({ id, name, job: jobOf(id) })),
		...subcategories.map(({ id, name, category }) => ({
			id,
			name,
			job: jobOf(id),
			category: { id: category, name: categoryNames.get(category)! }
		}))
	];
	if (new Set(fields.map(({ id }) => id)).size < fields.length) {
		throw new Error('A category and a subcategory share an id, so their awards would share an address');
	}
	const contenders: Contender[] = plugins.map(({ id, name, category, alsoIn, subcategories }) => {
		const file = histories.get(category);
		return {
			id,
			name,
			fields: [category, ...(alsoIn ?? []), ...(subcategories ?? [])],
			points: file ? decodeDownloads(file.dates, file.plugins[id]) : []
		};
	});

	for (const month of due) {
		const older = contenders.filter(({ points }) => points.length && points[0].date < `${month}-01`);
		const results = judge(month, dataDate, fields, contenders);
		// Those without counts near the end of the month have no result
		const counted = older.filter(({ points }) => downloadsIn(points, month) !== null);
		if (counted.length < older.length * MIN_SHARE_COUNTED || !results.awards.length) {
			console.log(`::warning::Only ${counted.length} of ${older.length} plugins were counted in ${month}, so its awards wait`);
			continue;
		}
		const awards = results.awards.map((award) => `\t\t${JSON.stringify(award)}`).join(',\n');
		const { awards: _, ...rest } = results;
		fs.writeFileSync(
			join(OUTPUT_DIR, `${month}.json`),
			`${JSON.stringify(rest, null, '\t').slice(0, -2)},\n\t"awards": [\n${awards}\n\t]\n}\n`
		);
		console.log(`Awards of ${month}: ${results.awards.length}`);
	}
} else console.log('Awards: no finished month to add');
