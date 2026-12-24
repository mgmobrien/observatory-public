import { test, expect } from '@playwright/test';

test.describe('Diagnostic — inspect page structure', () => {

  test('Home page structure', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);

    // Check for nav/header elements
    const navs = await page.locator('nav').count();
    const headers = await page.locator('header').count();
    console.log(`Home — nav elements: ${navs}, header elements: ${headers}`);

    // Check for any links
    const allLinks = await page.locator('a').evaluateAll(els =>
      els.map(el => ({ href: el.getAttribute('href'), text: el.textContent?.trim().substring(0, 50) }))
    );
    console.log(`Home — all links:`, JSON.stringify(allLinks.slice(0, 20), null, 2));

    await page.screenshot({ path: 'test-results/screenshots/diag-home.png', fullPage: true });
  });

  test('Plugins page structure', async ({ page }) => {
    await page.goto('/plugins');
    await page.waitForTimeout(1500);

    const bodyText = (await page.locator('body').textContent())?.substring(0, 500);
    console.log(`Plugins — first 500 chars of text: ${bodyText}`);

    // Check for inputs
    const inputs = await page.locator('input').evaluateAll(els =>
      els.map(el => ({
        type: el.getAttribute('type'),
        placeholder: el.getAttribute('placeholder'),
        role: el.getAttribute('role'),
        ariaLabel: el.getAttribute('aria-label')
      }))
    );
    console.log(`Plugins — inputs:`, JSON.stringify(inputs, null, 2));

    // Check for plugin-like links
    const pluginLinks = await page.locator('a[href*="/plugins/"]').count();
    console.log(`Plugins — links with /plugins/: ${pluginLinks}`);

    // Check all links
    const allLinks = await page.locator('a').evaluateAll(els =>
      els.map(el => ({ href: el.getAttribute('href'), text: el.textContent?.trim().substring(0, 50) }))
    );
    console.log(`Plugins — all links (first 10):`, JSON.stringify(allLinks.slice(0, 10), null, 2));

    await page.screenshot({ path: 'test-results/screenshots/diag-plugins.png', fullPage: true });
  });

  test('Plugin detail page structure', async ({ page }) => {
    await page.goto('/plugins/dataview');
    await page.waitForTimeout(1500);

    const bodyText = (await page.locator('body').textContent())?.substring(0, 800);
    console.log(`Plugin detail — first 800 chars of text: ${bodyText}`);

    const canvases = await page.locator('canvas').count();
    console.log(`Plugin detail — canvas elements: ${canvases}`);

    await page.screenshot({ path: 'test-results/screenshots/diag-plugin-detail.png', fullPage: true });
  });

  test('Categories page structure', async ({ page }) => {
    await page.goto('/categories');
    await page.waitForTimeout(1500);

    const bodyText = (await page.locator('body').textContent())?.substring(0, 500);
    console.log(`Categories — first 500 chars of text: ${bodyText}`);

    const categoryLinks = await page.locator('a[href*="/categories/"]').count();
    console.log(`Categories — links with /categories/: ${categoryLinks}`);

    const allLinks = await page.locator('a').evaluateAll(els =>
      els.map(el => ({ href: el.getAttribute('href'), text: el.textContent?.trim().substring(0, 50) }))
    );
    console.log(`Categories — all links (first 20):`, JSON.stringify(allLinks.slice(0, 20), null, 2));

    await page.screenshot({ path: 'test-results/screenshots/diag-categories.png', fullPage: true });
  });

  test('Category detail page structure', async ({ page }) => {
    await page.goto('/categories/ai-assistance');
    await page.waitForTimeout(1500);

    const bodyText = (await page.locator('body').textContent())?.substring(0, 500);
    console.log(`Category detail — first 500 chars: ${bodyText}`);

    const pluginLinks = await page.locator('a[href*="/plugins/"]').count();
    console.log(`Category detail — plugin links: ${pluginLinks}`);

    await page.screenshot({ path: 'test-results/screenshots/diag-category-detail.png', fullPage: true });
  });
});
