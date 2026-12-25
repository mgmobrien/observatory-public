import { get, writable } from 'svelte/store';
import { MAX_LINES, LINE_COLORS, leaderColors, pickedColors as colorsOf } from '$lib/downloads/colors';
import { buildSeries, type Range } from '$lib/downloads/series';
import type { TrendPlugin, Trends } from '$lib/downloads/trends';

/** Which plugins a category chart shows: the period's leaders until the reader picks others. */
export function createChartSelection(categoryId: string, trends: Trends) {
	const known = new Map(trends.plugins.map((plugin) => [plugin.id, plugin]));
	const ofLeaders = leaderColors(trends.leaders);

	const range = writable<Range>('year');
	const picked = writable<TrendPlugin[] | null>(null);
	const pickedColors = writable(ofLeaders);
	const message = writable<string | null>(null);

	async function load({ id, name }: { id: string; name: string }): Promise<TrendPlugin | null> {
		const loaded = known.get(id);
		if (loaded) return loaded;
		const response = await fetch(`/categories/${categoryId}/downloads/${encodeURIComponent(id)}.json`);
		if (!response.ok) throw new Error(`Request failed: ${id} (${response.status})`);
		const series = buildSeries(await response.json(), trends.end);
		if (!series) return null;
		const plugin = { id, name, series };
		known.set(id, plugin);
		return plugin;
	}

	const current = () => get(picked) ?? trends.leaders[get(range)].map((id) => known.get(id)!);

	async function toggle(plugin: { id: string; name: string }) {
		message.set(null);
		const before = current();
		if (before.some(({ id }) => id === plugin.id)) {
			if (before.length > 1) picked.set(before.filter(({ id }) => id !== plugin.id));
			return;
		}
		try {
			const added = await load(plugin);
			if (!added) {
				message.set(`${plugin.name} has no current download counts, so it can't be added.`);
				return;
			}
			const shown = current();
			if (shown.some(({ id }) => id === plugin.id)) return;
			if (shown.length >= MAX_LINES) {
				message.set(`The chart holds up to ${MAX_LINES} plugins. Turn one off to add ${plugin.name}.`);
				return;
			}
			const colors = get(picked) ? get(pickedColors) : ofLeaders;
			const taken = new Set(shown.map(({ id }) => colors.get(id)));
			const own = ofLeaders.get(plugin.id);
			const free = own !== undefined && !taken.has(own) ? own : LINE_COLORS.findIndex((_, i) => !taken.has(i));
			pickedColors.set(new Map([...colors, [plugin.id, free]]));
			picked.set([...shown, added]);
		} catch (err) {
			console.error('Error loading plugin history:', err);
			message.set(`Couldn't load the download history for ${plugin.name}, so please try again.`);
		}
	}

	/** Shows the plugins that a link names. `nameOf` can be asked only for those that never led. */
	async function restore(ids: string[], nameOf: (id: string) => Promise<string | undefined>) {
		const found = await Promise.all(
			ids.slice(0, MAX_LINES).map(async (id) => {
				const name = known.get(id)?.name ?? (await nameOf(id));
				return name ? load({ id, name }).catch(() => null) : null;
			})
		);
		const plugins = found.filter((plugin) => plugin !== null);
		if (!plugins.length) return;
		pickedColors.set(colorsOf(plugins.map(({ id }) => id), ofLeaders));
		picked.set(plugins);
	}

	return { range, restore, picked, ofLeaders, pickedColors, message, toggle };
}
