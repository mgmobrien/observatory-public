import { test, expect } from '@playwright/test';

test.describe('Visual regression — full-page screenshots', () => {

  test.describe('Desktop viewport (1280x720)', () => {
    test.use({ viewport: { width: 1280, height: 720 } });

    test('Home page', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'test-results/screenshots/visual-home-desktop.png', fullPage: true });
    });

    test('Plugin directory', async ({ page }) => {
      await page.goto('/plugins');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-plugins-desktop.png', fullPage: true });
    });

    test('Plugin detail (dataview)', async ({ page }) => {
      await page.goto('/plugins/dataview');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'test-results/screenshots/visual-plugin-detail-desktop.png', fullPage: true });
    });

    test('Categories', async ({ page }) => {
      await page.goto('/categories');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-categories-desktop.png', fullPage: true });
    });

    test('Category detail (ai-assistance)', async ({ page }) => {
      await page.goto('/categories/ai-assistance');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-category-detail-desktop.png', fullPage: true });
    });

  });

  test.describe('Mobile viewport (375x812 — iPhone)', () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test('Home page mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'test-results/screenshots/visual-home-mobile.png', fullPage: true });
    });

    test('Plugin directory mobile', async ({ page }) => {
      await page.goto('/plugins');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-plugins-mobile.png', fullPage: true });
    });

    test('Plugin detail mobile', async ({ page }) => {
      await page.goto('/plugins/dataview');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'test-results/screenshots/visual-plugin-detail-mobile.png', fullPage: true });
    });

    test('Categories mobile', async ({ page }) => {
      await page.goto('/categories');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-categories-mobile.png', fullPage: true });
    });

    test('Category detail mobile', async ({ page }) => {
      await page.goto('/categories/ai-assistance');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: 'test-results/screenshots/visual-category-detail-mobile.png', fullPage: true });
    });

  });
});
