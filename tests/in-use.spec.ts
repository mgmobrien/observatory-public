import { expect, test } from '@playwright/test';
import { describeUse, placesByUse, prepareInUse, shiftOf } from '../src/lib/in-use';

const all = (count: number) => ({ quarter: count, year: count, all: count });

test('Plugins are ordered by downloads and placed by use', () => {
	const use = { collected: '2026-12-26', vaults: all(100), plugins: { a: all(5), b: all(40), c: all(20), gone: all(9) } };
	const downloads: Record<string, number> = { a: 300, b: 100, c: 200 };
	const { plugins } = prepareInUse(use, (id) => (downloads[id] ? { name: id, downloads: downloads[id] } : null), 3);
	expect(plugins.map(({ id }) => id)).toEqual(['a', 'c', 'b']);
	expect(placesByUse(plugins, 'all')).toEqual([2, 1, 0]);
	expect([shiftOf(0, 2), shiftOf(1, 1), shiftOf(2, 0)]).toEqual(['lower', 'same', 'higher']);
	expect(describeUse(plugins, 'all')).toBe('b is last of these 3 by downloads, but 1st by use in all public vaults');
});

test('The homepage orders the plugins again for older vaults, and leads to the vaults', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'networkidle' });
	const chart = page.locator('section[aria-labelledby="use-title"]');
	const lists = chart.getByTestId('in-use').locator('ol');
	const read = (list: number) => lists.nth(list).locator('a').allInnerTexts();
	const [downloaded, used] = [await read(0), await read(1)];
	expect(downloaded).toHaveLength(15);
	expect([...used].sort()).toEqual([...downloaded].sort());

	const shares = () =>
		lists.nth(1).locator('li > span').evaluateAll((all) => all.map((one) => parseFloat(one.textContent!)));
	const before = await shares();
	expect(before).toEqual([...before].sort((a, b) => b - a));
	await chart.getByRole('button', { name: 'Any time' }).click();
	await expect.poll(shares).not.toEqual(before);
	expect(await read(0)).toEqual(downloaded);

	// What stands higher on the screen is read out first
	const tops = await lists.nth(1).locator('li').evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
	expect(tops).toEqual([...tops].sort((a, b) => a - b));

	await chart.getByRole('link', { name: /^Look inside \d+ vaults$/ }).click();
	await expect(page).toHaveURL('/loadouts');
});
