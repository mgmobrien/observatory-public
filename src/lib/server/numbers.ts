import { pluginMarkdown, type PluginFile } from '$lib/agent-files';
import type { AnswerNumbers } from '$lib/answers/api';
import { loadPlugin } from './page-data';

const MONTHS = 13;

const count = (value: number) => value.toLocaleString('en-US');

/** Everything we count about one plugin, and what changed in it lately */
export async function readPlugin(
	fetch: typeof globalThis.fetch,
	id: string
): Promise<AnswerNumbers[]> {
	const response = await fetch(`/observatory/plugins/${encodeURIComponent(id)}.json`);
	if (!response.ok) return [];
	const [file, page] = await Promise.all([
		response.json() as Promise<PluginFile>,
		loadPlugin(fetch, id)
	]);
	const months = file.monthly.slice(-MONTHS).flatMap(({ month, total }, i, all) => {
		const before = all[i - 1];
		return before ? `${month} ${count(Math.max(0, total - before.total))}` : [];
	});
	const { releases, awards, categoryWeek } = page;
	return [
		{
			page: `/plugins/${id}`,
			name: file.name,
			lines: [
				`About [${file.name}](${id}):`,
				pluginMarkdown(file),
				...(months.length
					? [`New downloads by month, the last one not over yet: ${months.join('; ')}.`]
					: []),
				...(categoryWeek
					? [
							`Place ${count(categoryWeek.rank)} of ${count(categoryWeek.of)} in its category by downloads this week.`
						]
					: []),
				...(releases?.headline ? [`What its latest versions are about: ${releases.headline}`] : []),
				...(releases?.page
					? [`[Every change in ${file.name}](page:/plugins/${id}/changes) lists its versions.`]
					: []),
				...(awards ?? []).map(({ month, job }) => `Most downloaded plugin for ${job} in ${month}.`)
			]
		}
	];
}
