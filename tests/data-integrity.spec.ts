import { test, expect } from '@playwright/test';
import { KNOWN } from './listed';

test.describe('Data integrity', () => {

  test('Home page chart has data (not empty)', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);

    // Seven plugins, each with a line that covers three months and the three before
    const lines = page.locator('section[aria-labelledby=explorer-title] [role=img] path');
    await expect(lines).toHaveCount(7);
    expect((await lines.first().getAttribute('d'))!.split('L').length).toBeGreaterThan(100);
  });

  test('Plugin directory shows >1000 plugins', async ({ page }) => {
    await page.goto('/plugins');
    await page.waitForTimeout(1000);

    const bodyText = await page.locator('main').textContent();

    // Look for plugin count indicator in the page
    // This could be "2,732 plugins", "showing 2732", etc.
    const countMatch = bodyText?.match(/(\d[,\d]*)\s*plugin/i);

    if (countMatch) {
      const count = parseInt(countMatch[1].replace(/,/g, ''));
      expect(count).toBeGreaterThan(1000);
    } else {
      // Alternative: count the number of plugin items visible
      // There should be at least some plugins listed
      const pluginItems = page.locator('a[href*="/plugins/"]');
      const itemCount = await pluginItems.count();
      // Even with pagination, first page should have items
      expect(itemCount).toBeGreaterThan(0);

      // Check if the static data shows the right count
      // (verify through the fetch of the JSON)
      const jsonResponse = await page.goto('/observatory/plugin-directory.json');
      const jsonData = await jsonResponse?.json();
      expect(jsonData?.plugins?.length).toBeGreaterThan(1000);
    }
  });

  test('Category page shows every category', async ({ page, request }) => {
    const metrics = await (await request.get('/observatory/category-metrics.json')).json();
    await page.goto('/categories');
    await page.waitForTimeout(1000);

    // Count category links/cards
    const categoryLinks = page.locator('a[href*="/categories/"]');
    const count = await categoryLinks.count();

    expect(count).toBeGreaterThanOrEqual(metrics.categories.length);

    // Take screenshot for visual verification
    await page.screenshot({ path: 'test-results/screenshots/categories-all.png', fullPage: true });
  });

  test('Plugin detail page shows download stats', async ({ page }) => {
    await page.goto('/plugins/dataview');
    await page.waitForTimeout(1000);

    const bodyText = await page.locator('body').textContent();

    // The page should mention downloads somewhere
    const hasDownloadInfo = bodyText?.toLowerCase().includes('download') ||
                           bodyText?.match(/\d{1,3}(,\d{3})*/) !== null; // or formatted numbers

    expect(hasDownloadInfo).toBe(true);

    // Dataview has millions of downloads, so we should see a large number
    const numbers = bodyText?.match(/(\d{1,3}(,\d{3})+)/g) || [];
    const largeNumbers = numbers.filter(n => parseInt(n.replace(/,/g, '')) > 100000);

    // At least one large number should appear (downloads)
    expect(largeNumbers.length).toBeGreaterThan(0);
  });

  test("Obsidian's review notice is not shown anywhere", async ({ request }) => {
    for (const path of [
      '/plugins/realclaudian',
      '/plugins/realclaudian.md',
      '/observatory/plugins/realclaudian.json',
      '/plugins',
      '/new',
      '/categories/ai-assistance',
      '/observatory/plugin-directory.json',
      '/observatory/plugin-classifications.json',
      '/observatory/departed-plugins.json',
      '/observatory/top-plugins.json',
      '/observatory/this-week.json'
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(await response.text(), path).not.toContain('manually reviewed by Obsidian');
    }
  });

  test('Plugin detail page shows plugin name and description', async ({ page }) => {
    await page.goto(`/plugins/${KNOWN.id}`);
    await page.waitForTimeout(1000);

    const bodyText = await page.locator('body').textContent();

    // Should show the plugin name
    expect(bodyText?.toLowerCase()).toContain(KNOWN.name.toLowerCase());

    // Should show the author (such as Michael Brenan, not the GitHub handle blacksmithgu)
    expect(bodyText?.toLowerCase()).toContain(KNOWN.author.toLowerCase());
  });

  test('Category detail shows plugins in that category', async ({ page }) => {
    await page.goto('/categories/ai-assistance');
    await page.waitForTimeout(1000);

    const bodyText = await page.locator('body').textContent();

    // Should mention "AI" somewhere
    expect(bodyText?.toLowerCase()).toContain('ai');

    // Should have plugin links
    const pluginLinks = page.locator('a[href*="/plugins/"]');
    const count = await pluginLinks.count();
    expect(count).toBeGreaterThan(0);

    await page.screenshot({ path: 'test-results/screenshots/category-ai-plugins.png', fullPage: true });
  });
});

test.describe('Growth and page weight', () => {

  test('Home page plugin count matches the directory', async ({ page, request }) => {
    const directory = await (await request.get('/observatory/plugin-directory.json')).json();
    await page.goto('/');
    await expect(page.getByText(/plugins, updated/)).toContainText(
      directory.plugins.length.toLocaleString('en-US')
    );
  });

  test('Category pages stay small and load the rest on demand', async ({ page, request }) => {
    const metrics = await (await request.get('/observatory/category-metrics.json')).json();
    const largest = metrics.categories.sort((a: any, b: any) => b.pluginCount - a.pluginCount)[0];
    const path = `/categories/${largest.id}`;
    const pageData = await request.get(`/observatory/page-data${path}.json`);
    const { category } = await pageData.json();

    const html = await (await request.get(path)).body();
    expect(html.length).toBeLessThan(500_000);

    await page.goto(path, { waitUntil: 'networkidle' });
    const rows = page.locator('table tbody tr');
    await expect(rows).toHaveCount(10);

    // The box looks through the whole category, not only the rows that show
    const search = page.getByRole('main').getByPlaceholder('Search plugins...');
    const everyPlugin = await (await request.get(`${path}/plugins.json`)).json();
    const { id, name } = everyPlugin[300];
    await search.fill(name);
    await expect(page.locator(`tbody a[href="/plugins/${id}"]`).first()).toBeVisible();
    await search.fill('');
    await expect(rows).toHaveCount(10);

    const showAll = page.getByRole('button', { name: /^Show all/ });
    expect((await showAll.boundingBox())!.y).toBeGreaterThan((await rows.last().boundingBox())!.y);
    await showAll.click();
    await expect(rows).toHaveCount(category.pluginCount, { timeout: 20000 });

    // Charting a plugin outside the top 10 fetches only that plugin's history
    const history = page.waitForResponse((r) => r.url().includes(`${path}/downloads/`));
    await rows.nth(10).locator('button').click();
    const points = await (await history).json();
    expect(points.length).toBeGreaterThan(0);
  });
});
