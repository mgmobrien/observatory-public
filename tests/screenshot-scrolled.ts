import { chromium } from '@playwright/test';

async function takeScrolledScreenshots() {
  const browser = await chromium.launch();
  const baseUrl = 'http://localhost:5185';

  // Desktop - home page scrolled to show the full category list
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: 'dark',
  });

  // Categories page - look at category cards
  const cats = await ctx.newPage();
  await cats.goto(`${baseUrl}/categories`, { waitUntil: 'networkidle', timeout: 15000 });
  await cats.waitForTimeout(2000);
  // Scroll to see cards
  await cats.evaluate(() => window.scrollTo(0, 300));
  await cats.waitForTimeout(500);
  await cats.screenshot({
    path: 'test-results/categories-cards-scrolled-desktop.png',
    fullPage: false,
  });

  // Plugin detail - scrolled to charts
  const detail = await ctx.newPage();
  await detail.goto(`${baseUrl}/plugins/dataview`, { waitUntil: 'networkidle', timeout: 15000 });
  await detail.waitForTimeout(2000);
  await detail.evaluate(() => window.scrollTo(0, 200));
  await detail.waitForTimeout(500);
  await detail.screenshot({
    path: 'test-results/plugin-detail-charts-desktop.png',
    fullPage: false,
  });

  // Plugin detail - scrolled to version history
  await detail.evaluate(() => window.scrollTo(0, 800));
  await detail.waitForTimeout(500);
  await detail.screenshot({
    path: 'test-results/plugin-detail-versions-desktop.png',
    fullPage: false,
  });

  // Wider viewport to see if layout adjusts
  const wideCtx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    colorScheme: 'dark',
  });
  const widePage = await wideCtx.newPage();
  await widePage.goto(`${baseUrl}/`, { waitUntil: 'networkidle', timeout: 15000 });
  await widePage.waitForTimeout(2000);
  await widePage.screenshot({
    path: 'test-results/home-wide-desktop.png',
    fullPage: true,
  });

  // Categories at wide
  const wideCats = await wideCtx.newPage();
  await wideCats.goto(`${baseUrl}/categories`, { waitUntil: 'networkidle', timeout: 15000 });
  await wideCats.waitForTimeout(2000);
  await wideCats.screenshot({
    path: 'test-results/categories-wide-desktop.png',
    fullPage: false,
  });

  await browser.close();
  console.log('Scrolled screenshots done!');
}

takeScrolledScreenshots();
