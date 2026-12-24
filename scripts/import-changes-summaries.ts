/**
 * Saves the version summaries from finished plugin profiles as src/lib/data/changes-summaries/{id}.json.
 *
 *   npx tsx scripts/import-changes-summaries.ts <folder with *.json profiles> <day written, YYYY-MM-DD>
 *
 * The profiles are written by a language model from release notes, so nothing in them is trusted:
 * versions that aren't releases of the plugin are dropped, and so is a theme left without any.
 * A summary that already covers the same version or a newer one is kept. Delete its file first to replace it.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import type { ChangesSummary } from '../src/lib/changes-summary';

const NOTES = 'src/lib/data/observatory-raw/github-release-notes';
const SUMMARIES = 'src/lib/data/changes-summaries';

type Release = { tag: string; publishedAt: string | null };
type Profile = {
	id: string;
	changes?: {
		through: string;
		headline: string;
		themes: Array<{ title: string; text: string; versions: string[] }>;
		workingOn?: string | null;
	} | null;
};

const [folder, written] = process.argv.slice(2);
if (!folder || !/^\d{4}-\d\d-\d\d$/.test(written ?? '')) {
	console.error('Usage: npx tsx scripts/import-changes-summaries.ts <folder> <YYYY-MM-DD>');
	process.exit(1);
}

const MARKUP = /https?:|\]\(|[<>`]/;
const skipped: Record<string, string[]> = {};
const skip = (reason: string, id: string) => (skipped[reason] ??= []).push(id);
let saved = 0;

for (const file of fs.readdirSync(folder).filter((name) => name.endsWith('.json'))) {
	for (const { id, changes } of JSON.parse(fs.readFileSync(join(folder, file), 'utf-8')) as Profile[]) {
		if (!changes) continue;
		// The id becomes a file name
		if (!/^[\w.-]+$/.test(id)) {
			skip('odd id', id);
			continue;
		}
		const notes = join(NOTES, `${id}.json`);
		if (!fs.existsSync(notes)) {
			skip('no release notes collected', id);
			continue;
		}
		const releases = (JSON.parse(fs.readFileSync(notes, 'utf-8')) as { releases: Release[] }).releases;
		const order = new Map(releases.map(({ tag }, index) => [tag, index]));

		const through = order.has(changes.through)
			? changes.through
			: [`v${changes.through}`, changes.through.replace(/^v/, '')].find((tag) => order.has(tag));
		if (!through) {
			skip('newest version is not a release', id);
			continue;
		}
		const themes = changes.themes
			.map((theme) => ({
				title: theme.title,
				text: theme.text,
				versions: [...new Set(theme.versions)].filter((tag) => order.has(tag))
			}))
			.filter((theme) => theme.versions.length > 0);
		if (themes.length === 0) {
			skip('no theme with a release', id);
			continue;
		}
		if (MARKUP.test([changes.headline, changes.workingOn, ...themes.flatMap((t) => [t.title, t.text])].join(' '))) {
			skip('markup or link', id);
			continue;
		}

		const path = join(SUMMARIES, `${id}.json`);
		if (fs.existsSync(path)) {
			const current = JSON.parse(fs.readFileSync(path, 'utf-8')) as ChangesSummary;
			// Newest release first, so a lower place means a newer version
			if ((order.get(current.through) ?? Infinity) <= (order.get(through) ?? Infinity) || current.written > written) {
				skip('already covered', id);
				continue;
			}
		}
		const summary: ChangesSummary = {
			through,
			written,
			basis: 'notes',
			headline: changes.headline,
			// Some are fragments, such as "Fixing problems from the review." Keep only full sentences.
			...(changes.workingOn && /^(The|Recent|Work) /.test(changes.workingOn) ? { workingOn: changes.workingOn } : {}),
			themes
		};
		fs.mkdirSync(SUMMARIES, { recursive: true });
		fs.writeFileSync(path, JSON.stringify(summary, null, ' ') + '\n');
		saved++;
	}
}

console.log(`Saved ${saved} summaries.`);
for (const [reason, ids] of Object.entries(skipped)) console.log(`Skipped ${ids.length}, ${reason}: ${ids.slice(0, 8).join(', ')}`);
