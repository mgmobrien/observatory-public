/**
 * Plugins that Observatory leaves out of every list, chart, total and guide, from
 * src/lib/data/blocked-plugins.json. docs/blocked-plugins.md says when one belongs there.
 *
 * Each keeps a page, which shows a notice and a few facts. `repos` blocks every repository whose
 * name starts that way, so that a new listing of the same plugin is left out from its first day.
 *
 * Imports here are relative because the data scripts run outside Vite.
 */
import list from './data/blocked-plugins.json' with { type: 'json' };
import { TELL_US } from './requests/agents';

export interface PluginNotice {
	original: { id: string; name: string };
	/** Set when the company behind this site makes the original */
	weMakeIt?: boolean;
	/** The day someone last checked that all of it is still true, and the version they checked */
	checked: string;
	version: string;
	evidence: Array<{ text: string; links: Array<{ text: string; url: string }> }>;
}

interface BlockedPlugin {
	notice?: PluginNotice;
	/** An earlier listing of the same plugin leads to this one's page */
	page?: string;
}

/** Written each night to static/observatory/blocked-plugins.json, by id */
export interface BlockedFacts {
	name: string;
	author: string;
	repo?: string;
	firstListed: string;
	/** The last copy of Obsidian's list that had it. Absent while it is listed. */
	lastListed?: string;
	totalDownloads: number | null;
}

export const blockedPlugins = new Map<string, BlockedPlugin>(Object.entries(list.plugins));

export const isBlockedRepo = (repo = '') =>
	list.repos.some((start) => repo.toLowerCase().startsWith(start));

/** For an entry of Obsidian's plugin list */
export const isBlocked = ({ id, repo }: { id: string; repo?: string }) =>
	blockedPlugins.has(id) || isBlockedRepo(repo);

/** The notice itself. Its evidence follows. */
export function noticeSummary({ original, weMakeIt }: PluginNotice): string {
	return (
		`We don't list this plugin, because it's an uncredited clone of ${original.name}.` +
		(weMakeIt ? ` We make ${original.name}, as well as this site.` : '')
	);
}

/** Said beside the plugin where there is room for one line */
export const shortNotice = (id: string): string => {
	const notice = blockedPlugins.get(id)?.notice;
	return notice ? `Uncredited clone of ${notice.original.name}` : 'Not in our lists';
};

export function blockedMarkdown(id: string, facts: BlockedFacts): string {
	const notice = blockedPlugins.get(id)?.notice;
	const { name, author, repo, firstListed, lastListed, totalDownloads } = facts;
	const sections = [`# ${name}`];
	if (notice) {
		sections.push(
			noticeSummary(notice),
			`The original is [${notice.original.name}](https://observatory.md/plugins/${notice.original.id}.md).`,
			notice.evidence
				.map(({ text, links }) => `- ${text} ${links.map((l) => `[${l.text}](${l.url})`).join(', ')}`)
				.join('\n'),
			`Checked on ${notice.checked}, for version ${notice.version}.`
		);
	}
	sections.push(
		[
			`- Plugin id: \`${id}\``,
			`- Author: ${author || 'unknown'}`,
			`- Repository: ${repo ? `https://github.com/${repo}` : 'unknown'}`,
			`- First listed: ${firstListed}`,
			...(lastListed ? [`- Last listed: ${lastListed}`] : []),
			`- Reported downloads: ${totalDownloads?.toLocaleString('en-US') ?? 'unknown'}`
		].join('\n'),
		'Observatory leaves this plugin out of its lists, charts and totals.',
		TELL_US
	);
	return `${sections.join('\n\n')}\n`;
}
