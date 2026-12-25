/**
 * Writes the page of changes of some plugins, for generate-page-data.ts. Reading release notes takes
 * long, and no plugin's notes depend on another's.
 */
import fs from 'fs';
import { join } from 'path';
import { parentPort, workerData } from 'worker_threads';
import {
	hasNotes,
	joinVersions,
	releaseDates,
	type ChangesPageData,
	type ReleaseNotesFile
} from '../../src/lib/changes';
import type { ChangesSummary } from '../../src/lib/changes-summary';
import type { PluginPageData } from '../../src/lib/page-data';
import type { PluginHistory } from '../../src/lib/utils/plugin-history';

const RELEASE_NOTES_DIR = 'src/lib/data/observatory-raw/github-release-notes';
const SUMMARIES_DIR = 'src/lib/data/changes-summaries';

export interface ChangesInput {
	outputDir: string;
	dataDate: string;
	plugins: Array<{
		id: string;
		name: string;
		author: string;
		maker?: string;
		versions: PluginHistory['versions'];
	}>;
}

/** What each plugin's own page needs to link to its changes */
export type Releases = Map<string, NonNullable<PluginPageData['releases']>>;

function writeChanges({ outputDir, dataDate, plugins }: ChangesInput): Releases {
	const releases: Releases = new Map();
	for (const { id, name, author, maker, versions: seen } of plugins) {
		const path = join(RELEASE_NOTES_DIR, `${id}.json`);
		if (!fs.existsSync(path)) continue;
		const file: ReleaseNotesFile = JSON.parse(fs.readFileSync(path, 'utf-8'));
		const versions = joinVersions(file, seen);
		const page = hasNotes(versions);
		let headline: string | undefined;
		if (page) {
			const summaryPath = join(SUMMARIES_DIR, `${id}.json`);
			const summary: ChangesSummary | undefined = fs.existsSync(summaryPath)
				? JSON.parse(fs.readFileSync(summaryPath, 'utf-8'))
				: undefined;
			headline = summary?.headline;
			const data: ChangesPageData = {
				id,
				name,
				author,
				maker,
				repo: file.repo,
				dataDate,
				summary,
				versions
			};
			fs.writeFileSync(join(outputDir, 'changes', `${id}.json`), JSON.stringify(data));
		}
		releases.set(id, {
			repo: file.repo,
			page,
			missing: versions.filter(({ onGitHub }) => !onGitHub).map(({ version }) => version),
			...releaseDates(file, seen),
			headline
		});
	}
	return releases;
}

parentPort!.postMessage(writeChanges(workerData));
