/**
 * Reads the text of a short guide, short/{slug}.md, for its page. The first paragraph is the lead, and
 * the links under "## Sources" become the list at the end. Only our own files go through this, so the
 * HTML is not cleaned.
 */
import { marked } from 'marked';
import type { SourceGroup } from './guides';

export interface ShortText {
	lead: string;
	body: string;
	sources: SourceGroup[];
}

/** [[plugin-id]] becomes a link with the plugin's name, and [[words|plugin-id]] one with other words */
const linkPlugins = (text: string, nameOf: (id: string) => string) =>
	text.replace(/\[\[(?:([^\]|]+)\|)?([^\]|]+)\]\]/g, (_, words: string | undefined, id: string) => {
		return `[${words ?? nameOf(id)}](/plugins/${id})`;
	});

export function readShortText(markdown: string, nameOf: (id: string) => string): ShortText {
	const [text, listed = ''] = linkPlugins(markdown, nameOf).split(/^## Sources\n/m);
	const [lead, ...rest] = text.trim().split(/\n{2,}/);
	const sources = listed
		.split(/^### /m)
		.slice(1)
		.map((group) => ({
			name: group.slice(0, group.indexOf('\n')).trim(),
			links: [...group.matchAll(/^- \[(.+)\]\((\S+)\)$/gm)].map(
				([, label, url]): [string, string] => [label, url]
			)
		}));
	return {
		lead: marked.parseInline(lead, { async: false }),
		// A wide table scrolls by itself on a phone
		body: marked
			.parse(rest.join('\n\n'), { async: false })
			.replace(/<table>[\s\S]*?<\/table>/g, '<div class="wide-table">$&</div>'),
		sources
	};
}
