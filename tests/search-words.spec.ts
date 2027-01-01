import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { KNOWN, isListed } from './listed';
import { guideOf, searched } from '../src/lib/search-words';
import { guides } from '../src/lib/guides/guides';

const subcategories: Array<{ category: string; id: string }> = JSON.parse(
	fs.readFileSync('static/observatory/page-data/subcategories.json', 'utf-8')
);

test('every subcategory has the words people search for, and none is left over', () => {
	expect(Object.keys(searched).sort()).toEqual(subcategories.map(({ id }) => id).sort());
	expect(new Set(Object.values(searched)).size).toBe(subcategories.length);
});

test('every guide linked from a subcategory exists', () => {
	const slugs = guides.map(({ slug }) => slug);
	for (const [id, slug] of Object.entries(guideOf)) {
		expect(subcategories.map(({ id }) => id)).toContain(id);
		expect(slugs, id).toContain(slug);
	}
});

test('a subcategory is titled with those words and links to its guide', async ({ page }) => {
	await page.goto('/categories/ai-assistance/ai-connections');
	await expect(page).toHaveTitle('Obsidian MCP, Claude and ChatGPT plugins compared | Observatory');
	await expect(page.locator('header a[href="/guides/connect-ai"]')).toBeVisible();
});

test('the description of a plugin opens with what it does', async ({ page }) => {
	const description = page.locator('meta[name="description"]');
	await page.goto(`/plugins/${KNOWN.id}`);
	await expect(description).toHaveAttribute('content', / See its history of [\d,]+ downloads/);
	if (isListed('dataview')) await expect(description).toHaveAttribute('content', /^Treats your vault /);
	if (isListed('rss-dashboard')) {
		await page.goto('/plugins/rss-dashboard');
		await expect(description).toHaveAttribute('content', /^Collects RSS feeds/);
	}
});

test('The sitemap says when guides and plugins last changed, and never names a day to come', async ({
	request
}) => {
	const sitemap = await (await request.get('/sitemap.xml')).text();
	const dates = new Map(
		[...sitemap.matchAll(/<loc>https:\/\/observatory\.md([^<]+)<\/loc>\s*<lastmod>([^<]+)</g)].map(
			([, page, date]) => [page, date]
		)
	);
	for (const { slug } of guides) expect(dates.get(`/guides/${slug}`), slug).toMatch(/^\d{4}-\d\d-\d\d$/);
	expect(dates.get(`/plugins/${KNOWN.id}`)).toBeTruthy();
	expect(dates.has('/privacy')).toBe(false);
	const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
	expect([...dates.values()].filter((date) => date > tomorrow)).toEqual([]);
});
