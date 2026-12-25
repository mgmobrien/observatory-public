import fs from 'node:fs';
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';

// Built once per deploy, so the full lists cost nothing to serve. They give
// search engines and agents a plain link to every plugin page.
export const prerender = true;

const read = (name: string) =>
	JSON.parse(fs.readFileSync(`static/observatory/${name}.json`, 'utf-8'));

let directory: Array<{
	id: string;
	name: string;
	author: string;
	downloads: number;
	category: string;
	alsoIn?: string[];
}>;
let makerOf: Record<string, string>;
let categories: Array<{ id: string; name: string }>;

function loadData() {
	directory ??= read('plugin-directory').plugins;
	makerOf ??= read('page-data/maker-of');
	categories ??= read('category-metrics').categories.map(
		({ id, name }: { id: string; name: string }) => ({ id, name })
	);
}

export const entries: EntryGenerator = () => {
	loadData();
	return categories.map(({ id }) => ({ categoryId: id }));
};

export const load: PageServerLoad = ({ params }) => {
	loadData();
	const category = categories.find((c) => c.id === params.categoryId);
	if (!category) throw error(404, `Category not found: ${params.categoryId}`);

	return {
		category,
		plugins: directory
			.filter((p) => [p.category, ...(p.alsoIn ?? [])].includes(category.id))
			.sort((a, b) => b.downloads - a.downloads)
			.map(({ id, name, author, downloads }) => ({ id, name, author, maker: makerOf[id], downloads }))
	};
};
