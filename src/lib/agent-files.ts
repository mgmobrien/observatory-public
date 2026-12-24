// Shape of the files written by scripts/generate-agent-files.ts. These are
// public and documented at /data and in static/llms.txt: update all three together.

import type { PluginNotice } from './blocked-plugins';
import { TELL_US } from './requests/agents';
import {
	AUTOMATIC_REVIEW_URL,
	REMOVAL_LIST_URL,
	describeDeparture,
	describeNote,
	type Departure
} from './departed-plugins';

export interface WindowedDownloads {
	/** A day on which Obsidian lowered the total adds nothing, because its downloads are unknown */
	count: number;
	/** The earlier day the count is measured from. */
	since: string;
}

export interface PluginFile {
	id: string;
	name: string;
	author: string;
	description: string;
	/** Only for a plugin that Observatory leaves out of its lists: see docs/blocked-plugins.md */
	notice?: {
		text: string | null;
		/** Id of the plugin it was copied from */
		original: string | null;
		evidence: PluginNotice['evidence'];
		page: string;
	};
	/** null for some plugins that were never classified */
	category: { id: string; name: string } | null;
	/** What it does in more detail, main one first. Empty when none fits or it was never classified. */
	subcategories: Array<{ id: string; name: string }>;
	/** null while the plugin is in Obsidian's list. listDate is the newest copy checked. */
	departure: (Departure & { listDate: string }) | null;
	tags: string[];
	links: { page: string; markdown: string; repository: string | null };
	dataDate: string;
	firstSeen: string;
	lastUpdated: string | null;
	downloads: {
		/** null if Obsidian never reported a count */
		total: number | null;
		lastDay: number | null;
		last7Days: WindowedDownloads | null;
		last30Days: WindowedDownloads | null;
		last365Days: WindowedDownloads | null;
	};
	/** Equal totals share a place. null when the plugin has left the list, or Obsidian has no current stats for it */
	rank: { overall: number; overallOf: number; inCategory: number; inCategoryOf: number } | null;
	versions: {
		/** In Obsidian's newest stats, which leave out many old versions */
		count: number;
		highest: { version: string; firstSeen: string; downloads: number }[];
	};
	daily: { date: string; total: number | null; new: number | null }[];
	monthly: { month: string; total: number }[];
}

export interface PluginLookupEntry {
	id: string;
	name: string;
	author: string;
	/** null if Obsidian never reported a count */
	downloads: number | null;
	/** Present when the plugin is no longer in Obsidian's list */
	lastListed?: string;
	/** Present when Observatory leaves the plugin out of its lists, and says why if it can */
	notice?: string;
}

/** First two ASCII letters or digits of the name, or "other" when there are fewer. */
export function lookupKey(name: string): string {
	const letters = name.toLowerCase().replace(/[^a-z0-9]/g, '');
	return letters.length >= 2 ? letters.slice(0, 2) : 'other';
}

const number = new Intl.NumberFormat('en-US');

function cell(value: string): string {
	return value.replace(/\s+/g, ' ').replace(/\|/g, '\\|');
}

function count(value: number | null): string {
	return value === null ? 'unknown' : number.format(value);
}

function windowed(value: WindowedDownloads | null): string {
	return value ? `${count(value.count)} (since ${value.since})` : 'unknown';
}

function departureMarkdown(departure: NonNullable<PluginFile['departure']>): string {
	const text = describeDeparture(departure, departure.listDate);
	const { reason, issue, note, successor } = departure;
	const wrote = !reason && note ? describeNote(note) : undefined;
	const sentences = [
		`**This plugin ${text.status}.** ${text.when}`,
		reason &&
			`[Obsidian's removal list](${REMOVAL_LIST_URL}) gives this reason: "${cell(reason)}"${issue ? ` ([discussion](${issue}))` : ''}.`,
		wrote &&
			note &&
			`${wrote.lead} [${wrote.link}](${note.url})${wrote.when}: ${cell(wrote.quotes)}${wrote.after ? ` ${wrote.after}` : ''}`,
		text.noReason,
		text.mentionAutomaticReview &&
			`One possible reason is that since May 2026 Obsidian [reviews every release automatically](${AUTOMATIC_REVIEW_URL}) and takes a plugin out when a release doesn't pass.`,
		successor &&
			`The same repository is now listed as [${cell(successor.name)}](https://observatory.md/plugins/${successor.id}.md).`
	];
	return `\n${sentences.filter(Boolean).join(' ')}\n`;
}

export function pluginMarkdown(plugin: PluginFile): string {
	const { downloads, rank, versions } = plugin;
	return `# ${cell(plugin.name)}

> ${cell(plugin.description)}
${plugin.departure ? departureMarkdown(plugin.departure) : ''}
- Plugin id: \`${plugin.id}\`
- Author: ${cell(plugin.author) || 'unknown'}
- Category: ${plugin.category ? `${plugin.category.name} (\`${plugin.category.id}\`)` : 'unknown'}${plugin.subcategories.length ? `\n- Subcategories: ${plugin.subcategories.map(({ name }) => name).join('; ')}` : ''}
- Tags: ${plugin.tags.join(', ') || 'none'}
- Repository: ${plugin.links.repository ?? 'unknown'}
- First seen in the Obsidian plugin directory: ${plugin.firstSeen}
- Last updated: ${plugin.lastUpdated?.slice(0, 10) ?? 'unknown'}

## Downloads

Data through ${plugin.dataDate}.

- Total: ${count(downloads.total)}
- Last day: ${count(downloads.lastDay)}
- Last 7 days: ${windowed(downloads.last7Days)}
- Last 30 days: ${windowed(downloads.last30Days)}
- Last 365 days: ${windowed(downloads.last365Days)}
- Rank by total: ${
		rank
			? `${count(rank.overall)} of ${count(rank.overallOf)} overall, ${count(rank.inCategory)} of ${count(rank.inCategoryOf)} in its category`
			: plugin.departure
				? 'none, because it is no longer listed'
				: "none, because Obsidian's stats leave it out for now"
	}

## Highest versions

${count(versions.count)} version${versions.count === 1 ? ' is' : 's are'} in Obsidian's newest stats, which can leave out old ones. "First seen" is the day a version first appeared in Obsidian's stats, which can be later than its release.

| Version | First seen | Downloads |
| --- | --- | --- |
${versions.highest.map((v) => `| ${cell(v.version)} | ${v.firstSeen} | ${count(v.downloads)} |`).join('\n')}

## Total downloads by month

Each total is the last one recorded in that month.

| Month | Total |
| --- | --- |
${plugin.monthly
	.slice(-12)
	.map((m) => `| ${m.month} | ${count(m.total)} |`)
	.join('\n')}

Daily numbers and the full monthly history: https://observatory.md/observatory/plugins/${plugin.id}.json
How to read this data: https://observatory.md/data

${TELL_US}
`;
}
