import { chromium } from '@playwright/test';

async function takeDetailScreenshots() {
  const browser = await chromium.launch();
  const baseUrl = 'http://localhost:5185';

  // Desktop context
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: 'dark',
  });

  // 1. Home page - crop just the top nav area (both bars)
  const home = await ctx.newPage();
  await home.goto(`${baseUrl}/`, { waitUntil: 'networkidle', timeout: 15000 });
  await home.waitForTimeout(1500);
  await home.screenshot({
    path: 'test-results/detail-dual-nav-desktop.png',
    clip: { x: 0, y: 0, width: 1280, height: 80 },
  });

  // 2. Home page footer
  await home.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await home.waitForTimeout(500);
  await home.screenshot({
    path: 'test-results/detail-footer-desktop.png',
    clip: { x: 0, y: 870, width: 1280, height: 30 },
  });

  // 3. Plugin detail page - header/breadcrumb area
  const detail = await ctx.newPage();
  await detail.goto(`${baseUrl}/plugins/dataview`, { waitUntil: 'networkidle', timeout: 15000 });
  await detail.waitForTimeout(1500);
  await detail.screenshot({
    path: 'test-results/detail-plugin-header-desktop.png',
    clip: { x: 0, y: 0, width: 1280, height: 150 },
  });

  // 4. Plugin detail page - the info cards area
  await detail.screenshot({
    path: 'test-results/detail-plugin-cards-desktop.png',
    clip: { x: 0, y: 30, width: 1280, height: 200 },
  });

  // 5. Categories page - the grid layout
  const cats = await ctx.newPage();
  await cats.goto(`${baseUrl}/categories`, { waitUntil: 'networkidle', timeout: 15000 });
  await cats.waitForTimeout(1500);
  await cats.screenshot({
    path: 'test-results/detail-categories-grid-desktop.png',
    clip: { x: 0, y: 30, width: 1280, height: 350 },
  });

  // 6. Plugins page - table header and first rows
  const plugins = await ctx.newPage();
  await plugins.goto(`${baseUrl}/plugins`, { waitUntil: 'networkidle', timeout: 15000 });
  await plugins.waitForTimeout(1500);
  await plugins.screenshot({
    path: 'test-results/detail-plugins-table-desktop.png',
    clip: { x: 0, y: 30, width: 1280, height: 300 },
  });

  // Mobile context
  const mobileCtx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    colorScheme: 'dark',
  });

  // 7. Mobile dual nav
  const mobileHome = await mobileCtx.newPage();
  await mobileHome.goto(`${baseUrl}/`, { waitUntil: 'networkidle', timeout: 15000 });
  await mobileHome.waitForTimeout(1500);
  await mobileHome.screenshot({
    path: 'test-results/detail-dual-nav-mobile.png',
    clip: { x: 0, y: 0, width: 375, height: 100 },
  });

  // 8. Mobile plugin detail top
  const mobileDetail = await mobileCtx.newPage();
  await mobileDetail.goto(`${baseUrl}/plugins/dataview`, { waitUntil: 'networkidle', timeout: 15000 });
  await mobileDetail.waitForTimeout(1500);
  await mobileDetail.screenshot({
    path: 'test-results/detail-plugin-header-mobile.png',
    clip: { x: 0, y: 0, width: 375, height: 300 },
  });

  await browser.close();
  console.log('Detail screenshots done!');
}

takeDetailScreenshots();
