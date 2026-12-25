import fs from 'node:fs';
import type { DepartedPluginsFile, DepartureNote } from '$lib/departed-plugins';
import type { PageServerLoad } from './$types';

// Built once per deploy. It gives search engines and agents a plain link to every
// departed plugin's page.
export const prerender = true;

const CHART_MONTHS = 24;

export const load: PageServerLoad = () => {
	const { plugins, listDate }: DepartedPluginsFile = JSON.parse(
		fs.readFileSync('static/observatory/departed-plugins.json', 'utf-8')
	);

	const makerOf: Record<string, string> = JSON.parse(
		fs.readFileSync('static/observatory/page-data/maker-of.json', 'utf-8')
	);

	const byMonth = new Map<
		string,
		Array<{
			id: string;
			name: string;
			author: string;
			maker?: string;
			lastListed: string;
			reason?: string;
			note?: DepartureNote;
		}>
	>();
	const newestFirst = Object.entries(plugins).sort(
		([, a], [, b]) => b.lastListed.localeCompare(a.lastListed) || a.name.localeCompare(b.name)
	);
	for (const [id, { name, author, lastListed, reason, note }] of newestFirst) {
		const month = lastListed.slice(0, 7);
		if (!byMonth.has(month)) byMonth.set(month, []);
		byMonth.get(month)!.push({ id, name, author, maker: makerOf[id], lastListed, reason, note });
	}

	const [year, month] = listDate.split('-').map(Number);
	const chart = Array.from({ length: CHART_MONTHS }, (_, i) => {
		const key = new Date(Date.UTC(year, month - CHART_MONTHS + i, 1)).toISOString().slice(0, 7);
		return { month: key, count: byMonth.get(key)?.length ?? 0 };
	});

	const countNotes = (kind: DepartureNote['kind']) =>
		newestFirst.filter(([, plugin]) => plugin.note?.kind === kind).length;

	return {
		listDate,
		total: newestFirst.length,
		withReason: newestFirst.filter(([, plugin]) => plugin.reason).length,
		withNote: {
			removed: countNotes('removed'),
			warned: countNotes('warned'),
			retired: countNotes('retired')
		},
		chart,
		months: Array.from(byMonth, ([month, plugins]) => ({ month, plugins }))
	};
};
