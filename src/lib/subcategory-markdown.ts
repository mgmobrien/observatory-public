/** The page of a subcategory as Markdown, for agents: /categories/{category}/{subcategory}.md */
import { formatCount } from './downloads/axis';
import { percentText } from './downloads/change';
import type { SubcategoryPageData, SubcategoryPlugin } from './subcategory-page';
import { TELL_US } from './requests/agents';
import type { Text } from './subcategory-news';

/** The Markdown stays small, because each plugin has a file of its own */
const ROWS = 40;

const cell = (text: string) => text.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
const link = ({ id, name }: { id: string; name: string }) =>
	`[${cell(name)}](https://observatory.md/plugins/${id}.md)`;
const words = (text: Text) =>
	text.map((part) => (typeof part === 'string' ? part : link(part))).join('');

const table = (plugins: SubcategoryPlugin[]) =>
	[
		'| Plugin | Id | Downloads, last 7 days | Change | What it does |',
		'| --- | --- | --- | --- | --- |',
		...plugins.map(
			(plugin) =>
				`| ${link(plugin)} | \`${plugin.id}\` | ${plugin.week === null ? 'unknown' : formatCount(plugin.week)}${plugin.uncounted ? ' (a day is missing)' : ''} | ${plugin.change === null ? 'unknown' : percentText(plugin.change)} | ${cell(plugin.description)}${plugin.mainly ? ` Mainly for: ${cell(plugin.mainly)}.` : ''} |`
		)
	].join('\n');

export function subcategoryMarkdown(data: SubcategoryPageData): string {
	const { category, subcategory, dataDate, plugins } = data;
	const nameOf = new Map([...plugins, ...data.guests].map((plugin) => [plugin.id, plugin]));
	const sections = [
		`# ${subcategory.name}: Obsidian plugins`,
		`> ${subcategory.description}`,
		[
			`- Category: [${category.name}](https://observatory.md/categories/${category.id})`,
			`- Plugins: ${formatCount(data.count)}. One that does several things counts in full in each place.`,
			`- Download counts through ${dataDate}. Downloads include updates, so they are not users.`
		].join('\n')
	];
	if (data.about) sections.push(data.about);
	if (data.choices.length) {
		sections.push(
			'## Which one for what',
			data.choices
				.map(
					({ want, tip, plugins }) =>
						`- **${want}:** ${plugins.map((id) => link(nameOf.get(id)!)).join(', ')}.${tip ? ` ${tip}` : ''}`
				)
				.join('\n')
		);
	}
	sections.push('## What changed', words(data.opening));
	if (data.note) sections.push(`In the week to ${data.note.end}: ${words(data.note.text)}`);
	if (data.news.length) {
		sections.push(data.news.map(({ text }) => `- ${words(text)}`).join('\n'));
	}
	sections.push(
		plugins.length > ROWS ? `## The ${ROWS} most downloaded this week` : '## Plugins',
		table(plugins.slice(0, ROWS))
	);
	sections.push(
		`[The full list](https://observatory.md/categories/${category.id}/${subcategory.id})`,
		TELL_US
	);
	return `${sections.join('\n\n')}\n`;
}
