import { chromium } from '@playwright/test';

async function takeScreenshots() {
  const browser = await chromium.launch();
  const baseUrl = 'http://localhost:5185';

  const pages = [
    { path: '/', name: 'home' },
    { path: '/plugins', name: 'plugins' },
    { path: '/plugins/dataview', name: 'plugin-detail-dataview' },
    { path: '/categories', name: 'categories' },
    { path: '/categories/ai-assistance', name: 'category-detail-ai' },
  ];

  const viewports = [
    { width: 1280, height: 900, label: 'desktop' },
    { width: 375, height: 812, label: 'mobile' },
  ];

  for (const page of pages) {
    for (const vp of viewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: 'dark',
      });
      const p = await context.newPage();

      try {
        await p.goto(`${baseUrl}${page.path}`, { waitUntil: 'networkidle', timeout: 15000 });
        // Wait a bit for charts to render
        await p.waitForTimeout(2000);

        // Take full page screenshot
        await p.screenshot({
          path: `test-results/${page.name}-${vp.label}.png`,
          fullPage: true,
        });

        // Also take viewport-only screenshot for above-the-fold
        await p.screenshot({
          path: `test-results/${page.name}-${vp.label}-fold.png`,
          fullPage: false,
        });

        console.log(`✓ ${page.name} @ ${vp.label}`);
      } catch (e) {
        console.error(`✗ ${page.name} @ ${vp.label}: ${e}`);
      }

      await context.close();
    }
  }

  await browser.close();
  console.log('Done!');
}

takeScreenshots();
