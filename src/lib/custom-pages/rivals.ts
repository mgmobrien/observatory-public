import example from './example.html?raw';

/**
 * The example page for any plugin and its rivals, at an address short enough to type:
 * /customize#rivals=dataview,datacore. The first one is the visitor's own.
 */
const RIVALS_PREFIX = '#rivals=';
const MOST = 8;

export const isRivalsLink = (hash: string) => hash.startsWith(RIVALS_PREFIX);

export function rivalsPage(hash: string): string {
	const ids = decodeURIComponent(hash.slice(RIVALS_PREFIX.length))
		.split(',')
		.map((id) => id.trim())
		.filter(Boolean);
	// These end up in code, so only what a plugin id can hold may pass
	if (ids.length < 2 || ids.length > MOST || !ids.every((id) => /^[\w.-]{1,100}$/.test(id))) {
		throw new Error('Not a list of plugins');
	}
	const [mine, ...rivals] = ids;
	return example
		.replace(/<title>.*<\/title>/, '<title>My plugin and its rivals</title>')
		.replace(/const MINE = .*;/, `const MINE = '${mine}';`)
		.replace(/const RIVALS = .*;/, `const RIVALS = ${JSON.stringify(rivals)};`);
}
