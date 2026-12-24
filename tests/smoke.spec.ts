import { test, expect } from '@playwright/test';

test.describe('Smoke tests — all pages load', () => {
  test('Home page loads with content', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    // Should have some visible text content
    await expect(page.locator('body')).not.toBeEmpty();
    // Take screenshot
    await page.screenshot({ path: 'test-results/screenshots/home-desktop.png', fullPage: true });
  });

  test('Plugins directory loads', async ({ page }) => {
    const response = await page.goto('/plugins');
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await page.screenshot({ path: 'test-results/screenshots/plugins-desktop.png', fullPage: true });
  });

  test('Plugin detail page loads (dataview)', async ({ page }) => {
    const response = await page.goto('/plugins/dataview');
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await page.screenshot({ path: 'test-results/screenshots/plugin-detail-desktop.png', fullPage: true });
  });

  test('Categories page loads', async ({ page }) => {
    const response = await page.goto('/categories');
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await page.screenshot({ path: 'test-results/screenshots/categories-desktop.png', fullPage: true });
  });

  test('Category detail page loads (ai-assistance)', async ({ page }) => {
    const response = await page.goto('/categories/ai-assistance');
    expect(response?.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await page.screenshot({ path: 'test-results/screenshots/category-detail-desktop.png', fullPage: true });
  });

});
