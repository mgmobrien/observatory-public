import { readFileSync } from 'node:fs';

const { plugins } = JSON.parse(readFileSync('static/observatory/plugin-directory.json', 'utf-8'));
const ids = new Set<string>(plugins.map(({ id }: { id: string }) => id));

/**
 * Whether Obsidian still lists a plugin. Plugins leave the list any night, and a test that needs a
 * certain one would then stop the nightly numbers although nothing on the site is wrong.
 */
export const isListed = (id: string) => ids.has(id);

/** The first of these plugins that is still listed */
export function firstListed(...candidates: string[]): string {
	const id = candidates.find(isListed);
	if (!id) throw new Error(`None of these plugins is listed any more: ${candidates.join(', ')}`);
	return id;
}

/** Plugins that were counted once or twice so far: some without a first day in the list yet, and some of the newest */
export function justListed(): string[] {
	const dated = plugins.filter(({ birthdate }: { birthdate?: string }) => birthdate);
	const newest = dated.reduce((last: string, { birthdate }: { birthdate: string }) => (birthdate > last ? birthdate : last), '');
	return [
		...plugins.filter(({ birthdate }: { birthdate?: string }) => !birthdate).slice(0, 3),
		...dated.filter(({ birthdate }: { birthdate: string }) => birthdate === newest).slice(0, 3)
	].map(({ id }: { id: string }) => id);
}
