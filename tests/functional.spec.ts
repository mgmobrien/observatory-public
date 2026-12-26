import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test.describe('Functional tests — search, pagination, navigation', () => {

  test.describe('Plugin directory', () => {
    test('Search input filters results', async ({ page }) => {
      await page.goto('/plugins');
      // Wait for the plugin list to be populated
      await page.waitForTimeout(1000);

      // Find the search input
      const searchInput = page.locator('input[type="text"], input[type="search"], input[placeholder*="earch"], input[placeholder*="ilter"]').first();

      if (await searchInput.count() > 0) {
        // Get initial content for comparison
        const initialContent = await page.locator('body').textContent();

        // Type a search query
        await searchInput.fill('dataview');
        await page.waitForTimeout(500);

        const afterSearchContent = await page.locator('body').textContent();

        // Content should change after searching
        // The word "dataview" should appear in results
        expect(afterSearchContent?.toLowerCase()).toContain('dataview');

        await page.screenshot({ path: 'test-results/screenshots/plugins-search-results.png', fullPage: true });
      } else {
        // No search input found — report it
        await page.screenshot({ path: 'test-results/screenshots/plugins-no-search-input.png', fullPage: true });
        test.fail(true, 'No search input found on /plugins page');
      }
    });

    test('The chart follows the category, and gives way to search results', async ({ page }) => {
      await page.goto('/plugins');
      const title = page.locator('#sky-title');
      await expect(title).toContainText(/\d+% of the plugins in Obsidian's list arrived since May 2026/);
      await page.goto('/plugins?category=ai-assistance');
      await expect(title).toContainText('of the AI Assistance plugins');
      await page.goto('/plugins?search=kanban');
      await expect(page.locator('tbody tr').first()).toBeVisible();
      await expect(title).toHaveCount(0);
      // The same for words typed on the page, which come after a # in the address
      await page.goto('/plugins#search=kanban');
      await expect(page.locator('tbody tr').first()).toContainText('Kanban');
      await expect(title).toHaveCount(0);
    });

    for (const [device, width, height] of [
      ['a computer', 1280, 900],
      ['a phone', 390, 844]
    ] as const) {
      test(`The search box stands on top of the list on ${device}, and stays there`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto('/plugins', { waitUntil: 'networkidle' });
        const main = page.getByRole('main');
        const input = main.getByPlaceholder('Search plugins...');
        const top = async () => (await input.boundingBox())!.y;
        const chart = (await page.locator('#sky-title').boundingBox())!;
        const list = (await page.locator('thead').boundingBox())!;
        expect(await top()).toBeGreaterThan(chart.y);
        expect(list.y - (await top())).toBeLessThan(170);

        await input.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().top - 200));
        let before = await top();
        const stays = async () => expect(Math.abs((await top()) - before)).toBeLessThan(3);
        await input.pressSequentially('kanban', { delay: 50 });
        await expect(page.locator('tbody tr').first()).toContainText('Kanban');
        await stays();
        await expect(input).toBeFocused();
        // Few results make the page short
        await input.fill('xqzzv blorp');
        await expect(page.getByText('No results.')).toBeVisible();
        await stays();
        await input.fill('');
        await expect(page.locator('tbody tr').first()).toContainText('Copilot');
        await stays();
        await main.getByRole('button', { name: 'Filter by category' }).click();
        // The menu slides open, and a click before it has settled would scroll the page
        await page.waitForTimeout(400);
        // Bringing the button into view can already have scrolled the page a little
        before = await top();
        await page.getByRole('menuitem', { name: 'AI Assistance' }).click();
        await expect(page.locator('#sky-title')).toContainText('of the AI Assistance plugins');
        await stays();
      });
    }

    test('The directory fits a phone and shows a line for each plugin', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto('/plugins', { waitUntil: 'networkidle' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      expect(await page.locator('tbody svg path').count()).toBeGreaterThan(50);
      const { plugins } = await (await page.request.get('/observatory/page-data/directory.json')).json();
      expect(plugins.every(({ weeks }: { weeks: string }) => /^([0-9a-z]*\.){25}[0-9a-z]*$/.test(weeks))).toBe(true);
    });

    test('Pagination works', async ({ page }) => {
      await page.goto('/plugins');
      await page.waitForTimeout(1000);

      // Look for pagination controls
      const paginationButtons = page.locator('button, a').filter({ hasText: /^2$/ });
      const nextButton = page.locator('button, a').filter({ hasText: /next|›|»|→/i });

      // Try page 2 button first, then next button
      let paginationTarget = paginationButtons.first();
      if (await paginationTarget.count() === 0) {
        paginationTarget = nextButton.first();
      }

      if (await paginationTarget.count() > 0) {
        // Capture content before pagination
        const beforeContent = await page.content();

        await paginationTarget.click();
        await page.waitForTimeout(500);

        const afterContent = await page.content();

        // Content should change after pagination
        expect(afterContent).not.toBe(beforeContent);

        await page.screenshot({ path: 'test-results/screenshots/plugins-page-2.png', fullPage: true });
      } else {
        await page.screenshot({ path: 'test-results/screenshots/plugins-no-pagination.png', fullPage: true });
        test.fail(true, 'No pagination controls found on /plugins page');
      }
    });
  });

  test.describe('Category navigation', () => {
    test('Clicking a category navigates to detail', async ({ page }) => {
      await page.goto('/categories');
      const tile = page.getByRole('list', { name: /Categories by downloads/ }).getByRole('link').first();
      const href = await tile.getAttribute('href');
      await tile.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
    });

    test('Every category is on the page, however small', async ({ page }) => {
      const metrics = JSON.parse(readFileSync('static/observatory/category-metrics.json', 'utf8'));
      await page.goto('/categories');
      const names = metrics.categories.map(({ name }: { name: string }) => name).sort();
      const listed = await page.locator('main h3 a').allTextContents();
      expect(listed.map((name) => name.trim()).sort()).toEqual(names);
    });

    test('Choosing an order sorts the category cards', async ({ page }) => {
      await page.goto('/categories', { waitUntil: 'networkidle' });
      const names = page.locator('main h3 a');
      const before = await names.allTextContents();
      await page.getByRole('button', { name: 'Name', exact: true }).or(page.getByRole('radio', { name: 'Name', exact: true })).first().click();
      await expect(names).toHaveText([...before].sort((a, b) => a.localeCompare(b)));
    });
  });

  test.describe('Plugin detail', () => {
    test('Chart renders on plugin detail page', async ({ page }) => {
      await page.goto('/plugins/dataview');
      await page.waitForTimeout(2000);

      const bars = page.locator('section[aria-labelledby=downloads-title] [role=img] rect');
      expect(await bars.count()).toBeGreaterThan(40);
      await page.screenshot({ path: 'test-results/screenshots/plugin-detail-chart.png', fullPage: true });
    });
  });

  test.describe('Navigation', () => {
    test('Header navigation links work', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(500);

      // Check for nav links
      const navLinks = page.locator('nav a, header a');
      const count = await navLinks.count();

      expect(count).toBeGreaterThan(0);

      // Try to find and click the plugins link
      const pluginsLink = page.locator('nav a, header a').filter({ hasText: /plugin/i }).first();
      if (await pluginsLink.count() > 0) {
        await pluginsLink.click();
        await expect(page).toHaveURL(/\/plugins/);
      }

      // Navigate back to home
      await page.goto('/');
      await page.waitForTimeout(500);

      // Try to find and click the categories link
      const categoriesLink = page.locator('nav a, header a').filter({ hasText: /categor/i }).first();
      if (await categoriesLink.count() > 0) {
        await categoriesLink.click();
        await expect(page).toHaveURL(/\/categories/);
      }
    });

    test('Plugin links from directory navigate to detail', async ({ page }) => {
      await page.goto('/plugins');
      await page.waitForTimeout(1000);

      // Click the first plugin link
      const pluginLink = page.locator('a[href*="/plugins/"]').first();
      if (await pluginLink.count() > 0) {
        await pluginLink.click();
        await page.waitForTimeout(500);

        // Should be on a plugin detail page
        const url = page.url();
        expect(url).toMatch(/\/plugins\/[a-z0-9-]+/);

        await page.screenshot({ path: 'test-results/screenshots/plugin-detail-navigated.png', fullPage: true });
      }
    });
  });
});
