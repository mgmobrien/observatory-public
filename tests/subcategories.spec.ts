import { expect, test } from '@playwright/test';

type Listed = { id: string; name: string; subcategories: string[] };

const CATEGORY = 'task-management';

test.describe('Subcategories', () => {
	test('Category pages count and filter by subcategory', async ({ page, request }) => {
		const read = async (path: string) => (await request.get(`/observatory/page-data/${path}.json`)).json();
		const { subcategories } = await read(`categories/${CATEGORY}`);
		const plugins: Listed[] = await read(`category-plugins/${CATEGORY}`);
		await page.goto(`/categories/${CATEGORY}`);
		const nav = page.getByRole('navigation', { name: /^Subcategories of/ });

		if (!subcategories.length) {
			// The nightly data has not been sorted into subcategories yet
			await expect(nav).toHaveCount(0);
			return;
		}

		await expect(nav.getByRole('link')).toHaveCount(subcategories.length);
		for (const { id, count } of subcategories) {
			expect(plugins.filter((plugin) => plugin.subcategories.includes(id)).length, id).toBe(count);
		}

		const chosen = subcategories.at(-1);
		const names = plugins
			.filter((plugin) => plugin.subcategories.includes(chosen.id))
			.map(({ id }) => id);
		await expect(nav.getByRole('link', { name: chosen.name })).toHaveAttribute(
			'href',
			`/categories/${CATEGORY}/${chosen.id}`
		);
		await page.goto(`/categories/${CATEGORY}?subcategory=${chosen.id}#plugins`);
		await expect(page).toHaveURL(new RegExp(`subcategory=${chosen.id}`));
		await expect(page.getByRole('heading', { name: chosen.name, exact: true })).toBeVisible();
		const rows = page.locator('table tbody a[href^="/plugins/"]');
		await expect(rows).toHaveCount(Math.min(10, names.length));
		const shown = await rows.evaluateAll((links) =>
			links.map((link) => link.getAttribute('href')!.slice('/plugins/'.length))
		);
		for (const id of shown) expect(names).toContain(decodeURIComponent(id));

		await page.getByRole('button', { name: chosen.name }).click();
		await page.getByRole('menuitem', { name: 'Show all subcategories' }).click();
		await expect(page).toHaveURL(new RegExp(`/categories/${CATEGORY}$`));
	});

	test('The table shows whole names and numbers on a phone', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`/categories/${CATEGORY}`);
		const cells = page.locator('table tbody tr').first().locator('td:visible');
		await expect(cells).toHaveCount(2);
		await expect(cells.last()).toHaveText(/^\s*[\d,]+\s*$/);
		const isCut = await cells
			.last()
			.locator('div')
			.first()
			.evaluate((cell) => cell.scrollWidth > cell.clientWidth);
		expect(isCut).toBe(false);
	});

	test('Plugin pages name the subcategories and link to them', async ({ page, request }) => {
		const response = await request.get('/observatory/page-data/plugins/dataview.json');
		const { subcategories = [] } = await response.json();
		await page.goto('/plugins/dataview');
		for (const { id, name, category } of subcategories) {
			const link = page.getByRole('link', { name, exact: true }).first();
			await expect(link).toHaveAttribute('href', `/categories/${category}/${id}`);
		}
	});

	test('The directory filters by subcategory within a category', async ({ request }) => {
		const { subcategories } = await (
			await request.get('/observatory/page-data/directory.json')
		).json();
		const [largest] = subcategories[CATEGORY];
		const total = async (query: string) =>
			Number(
				(await (await request.get(`/plugins/__data.json?category=${CATEGORY}${query}`)).text()).match(
					/"total":(\d+)/
				)?.[1]
			);
		// Without a known subcategory, the whole category shows
		expect(await total('&subcategory=no-such-one')).toBe(await total(''));
		if (largest) expect(await total(`&subcategory=${largest.id}`)).not.toBe(await total(''));
	});
});
