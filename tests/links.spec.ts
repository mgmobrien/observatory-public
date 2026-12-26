import { test, expect, type Page } from '@playwright/test';

/** For each link, whether it goes to another site and whether it shows the arrow */
const linksOn = (page: Page) =>
	page.locator('a[href]:not([data-mark])').evaluateAll((links) =>
		// Links inside a drawing have no room for an arrow
		links.filter((link): link is HTMLAnchorElement => link instanceof HTMLAnchorElement).map((link) => {
			const after = getComputedStyle(link, '::after');
			return {
				href: link.href,
				leaves: link.protocol.startsWith('http') && ![location.host, 'observatory.md'].includes(link.host),
				arrow: after.content !== 'none' && (after.maskImage || after.webkitMaskImage).startsWith('url(')
			};
		})
	);

for (const path of [
	'/',
	'/plugins/dataview',
	'/makers/kepano',
	'/guides/task-management',
	'/data',
	'/loadouts',
	'/loadouts/vaults/research-vault'
]) {
	test(`${path}: links show an arrow when they leave the site, and only then`, async ({ page }) => {
		await page.goto(path);
		const links = await linksOn(page);
		expect(links.some(({ leaves }) => leaves)).toBe(true);
		expect(links.filter(({ leaves, arrow }) => leaves !== arrow).map(({ href }) => href)).toEqual([]);
	});
}

test('Screen readers hear that a link leaves the site', async ({ page }) => {
	await page.goto('/makers/kepano');
	await expect(page.getByRole('link', { name: /^defuddle.*opens another site/ })).toBeVisible();
});

test('The whole card of another project can still be clicked', async ({ page }) => {
	await page.goto('/makers/kepano');
	const link = page.getByRole('link', { name: /^defuddle/ });
	const card = page.locator('.link-card').filter({ has: link });
	await card.scrollIntoViewIfNeeded();
	const box = (await card.boundingBox())!;
	const hit = await page.evaluate(
		([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href'),
		[box.x + box.width - 12, box.y + box.height - 12]
	);
	expect(hit).toBe('https://github.com/kepano/defuddle');
});
