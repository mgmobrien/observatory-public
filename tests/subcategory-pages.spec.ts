import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { formatCount } from '../src/lib/downloads/axis';
import type { Subcategory } from '../src/lib/subcategories';
import { fillNote } from '../src/lib/subcategory-notes';
import {
	readText,
	type Job,
	type SubcategoryPageData,
	type SubcategoryText
} from '../src/lib/subcategory-page';

const CATEGORIES = 'src/lib/data/observatory-derived/categories';
const TEXTS = 'src/lib/data/subcategory-texts';
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf-8'));
const jobs = read<Record<string, Job>>('src/lib/data/jobs.json');
const subcategories = read<Subcategory[]>(`${CATEGORIES}/subcategories.json`);

test.describe('The text of a subcategory', () => {
	test('Every subcategory has one, with jobs from the one list', () => {
		const written = fs.readdirSync(TEXTS).map((file) => file.slice(0, -'.json'.length));
		expect(written.sort()).toEqual(subcategories.map(({ id }) => id).sort());

		const shown = written.flatMap((id) => {
			const { jobs: ids } = read<SubcategoryText>(`${TEXTS}/${id}.json`);
			expect(ids.length, id).toBeGreaterThan(0);
			expect(new Set(ids).size, id).toBe(ids.length);
			return ids;
		});
		expect([...new Set(shown)].sort()).toEqual(Object.keys(jobs).sort());
	});

	test('What it says about a subcategory holds no numbers, which would go out of date', () => {
		for (const { want, tip } of Object.values(jobs)) expect(tip ?? '', want).not.toMatch(/\d{2,}/);
		for (const { id } of subcategories) {
			expect(read<SubcategoryText>(`${TEXTS}/${id}.json`).about, id).not.toMatch(/\d{2,}/);
		}
	});
});

test.describe('The weekly note', () => {
	const plugin = {
		id: 'a',
		name: 'A',
		description: '',
		week: 150,
		change: 0.5,
		weeks: [100, 150],
		since: '2026-12-04',
		version: null
	};
	const data = {
		week: 300,
		count: 2,
		plugins: [
			plugin,
			{ ...plugin, id: 'gap', uncounted: 1 },
			{ ...plugin, id: 'gap-before', change: 0.25 }
		]
	} as unknown as SubcategoryPageData;
	const fill = (note: string) => fillNote(note, data, formatCount, (date) => date);

	test('Numbers come from the counts', () => {
		expect(
			fill('[[a]] went from {{a.before}} to {{a.week}}, up {{a.change}}, {{a.share}} of {{week}}.')
		).toBe('[[a]] went from 100 to 150, up 50%, 50% of 300.');
	});

	test('A note with a number of its own, a stranger or an unknown count is refused', () => {
		expect(() => fill('[[a]] had 150 downloads.')).toThrow(/150/);
		expect(() => fill('[[a]] doubled.')).toThrow(/doubled/);
		expect(() => fill('[[b]] arrived.')).toThrow(/b is not one of its plugins/);
		expect(() => fill('[[gap]] had {{gap.week}}.')).toThrow(/not known this week/);
		expect(fill('[[gap-before]] rose {{gap-before.change}}.')).toBe('[[gap-before]] rose 25%.');
		expect(() => fill('{{gap-before.before}}')).toThrow(/lacks a day/);
	});

	test('A plugin that has left since keeps its name and link, and a wrong id is refused', () => {
		const names = new Map([['gone', 'Gone']]);
		const read = (text: string) => readText(text, (id) => names.get(id));
		expect(read('[[gone]] rose.')).toEqual([{ id: 'gone', name: 'Gone' }, ' rose.']);
		expect(() => read('[[typo]] rose.')).toThrow(/typo/);
	});
});

test.describe('The page of a subcategory', () => {
	const PATH = '/categories/task-management/kanban';

	test('It works without scripts and says how many plugins there are', async ({ request }) => {
		const data: SubcategoryPageData = await (
			await request.get('/observatory/page-data/subcategories/kanban.json')
		).json();
		const html = await (await request.get(PATH)).text();
		expect(html.match(/<h1[\s\S]*?<\/h1>/)![0]).toContain(data.subcategory.name);
		expect(html).toContain('What do you want to do?');
		expect(html).toContain(`${formatCount(data.count)} plugins in`);
		expect(html).toContain(`href="/plugins/${data.plugins[0].id}"`);
		expect(html).toContain(`<link rel="canonical" href="https://observatory.md${PATH}"`);

		// The same number as on the page of its category
		const { subcategories } = await (
			await request.get('/observatory/page-data/categories/task-management.json')
		).json();
		const listed = subcategories.find(({ id }: { id: string }) => id === 'kanban');
		if (listed) expect(data.count).toBe(listed.count);
	});

	test('Agents get it as Markdown, and only under its own category', async ({ request }) => {
		const markdown = await request.get(`${PATH}.md`);
		expect(markdown.headers()['content-type']).toContain('text/markdown');
		expect(await markdown.text()).toContain('## Which one for what');
		expect((await request.get('/categories/ai-assistance/kanban.md')).status()).toBe(404);
	});

	test('Picking a job shows its plugins, and a name in the key hides its band', async ({
		page
	}) => {
		const errors: string[] = [];
		page.on('pageerror', ({ message }) => errors.push(message));
		await page.goto(PATH, { waitUntil: 'networkidle' });
		const data: SubcategoryPageData = await (
			await page.request.get('/observatory/page-data/subcategories/kanban.json')
		).json();
		const last = data.choices.at(-1)!;
		const { name } = [...data.plugins, ...data.guests].find(({ id }) => id === last.plugins[0])!;
		const section = page.locator('section', {
			has: page.getByRole('heading', { name: 'What do you want to do?' })
		});
		await section.getByRole('button', { name: last.want, exact: true }).click();
		await expect(section.getByRole('link', { name, exact: true })).toBeVisible();

		const key = page
			.getByRole('region', { name: 'Downloads of the largest plugins' })
			.getByRole('button', { name: 'All others' });
		await expect(key).toHaveAttribute('aria-pressed', 'true');
		await key.click();
		await expect(key).toHaveAttribute('aria-pressed', 'false');

		const small = page.locator('.link-card', {
			has: page.getByRole('link', { name: 'Task lists', exact: true })
		});
		await small.locator('svg').hover();
		await expect(page.getByText('Open Task lists')).toBeVisible();
		await small.locator('svg').click();
		await expect(page).toHaveURL(/task-management\/task-lists$/);
		expect(errors).toEqual([]);
	});

	test('Search finds it', async ({ request }) => {
		const { subcategories } = await (
			await request.post('/api/search', { data: { query: 'kanban' } })
		).json();
		const { subcategories: placed } = await (
			await request.get('/observatory/page-data/directory.json')
		).json();
		// None before the nightly update has placed the plugins
		if (placed['task-management']?.length) {
			expect(subcategories.map(({ id }: { id: string }) => id)).toContain('kanban');
		}
	});
});
