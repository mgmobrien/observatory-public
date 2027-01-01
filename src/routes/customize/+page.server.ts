import { examplePage, examplePlugins } from '$lib/custom-pages/example';
import example from '$lib/custom-pages/example.html?raw';
import { listedPlugins } from '$lib/server/listed-plugins';
import { canSave } from '$lib/server/saved-pages';

export const prerender = true;

export const load = () => {
	const listed = listedPlugins();
	const { id, name } = examplePlugins(listed).mine;
	return { canSave: canSave(), example: { id, name, html: examplePage(example, listed) } };
};
