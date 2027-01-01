/**
 * The plugins that the example page and the instructions for agents can be about, all from one
 * category. Any plugin can leave Obsidian's list overnight, and then the next one takes its place.
 */
const CANDIDATES = [
	'tasknotes',
	'obsidian-tasks-plugin',
	'operon',
	'obsidian-kanban',
	'obsidian-reminder-plugin',
	'obsidian-day-planner',
	'obsidian-checklist-plugin'
];
const RIVALS = 4;

export interface ListedPlugin {
	id: string;
	name: string;
	category: string;
}

/** The plugin that the example is about, and its rivals. Takes the plugins on Obsidian's list. */
export function examplePlugins(listed: ListedPlugin[]): { mine: ListedPlugin; rivals: ListedPlugin[] } {
	const byId = new Map(listed.map((plugin) => [plugin.id, plugin]));
	const [mine, ...rivals] = CANDIDATES.flatMap((id) => byId.get(id) ?? []);
	if (!rivals.length) throw new Error('Too few plugins of the example are still listed');
	return { mine, rivals: rivals.slice(0, RIVALS) };
}

/** example.html for other plugins */
export function pageFor(example: string, title: string, mine: string, rivals: string[]): string {
	return example
		.replace(/<title>.*<\/title>/, () => `<title>${title}</title>`)
		.replace(/const MINE = .*;/, () => `const MINE = '${mine}';`)
		.replace(/const RIVALS = .*;/, () => `const RIVALS = ${JSON.stringify(rivals)};`);
}

/** instructions.md with real ids in its examples */
export function fillInstructions(instructions: string, listed: ListedPlugin[]): string {
	const { mine, rivals } = examplePlugins(listed);
	return instructions
		.replaceAll('{MINE}', mine.id)
		.replaceAll('{RIVAL}', rivals[0].id)
		.replaceAll('{CATEGORY}', mine.category);
}

export function examplePage(example: string, listed: ListedPlugin[]): string {
	const { mine, rivals } = examplePlugins(listed);
	const name = mine.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
	return pageFor(example, `${name} and its rivals`, mine.id, rivals.map(({ id }) => id));
}
