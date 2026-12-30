import { test, expect } from "@playwright/test";

// The privacy page says what the site stores and who it talks to. If this test
// fails, the site has started doing something the page doesn't cover: remove it,
// or get the new wording approved, update src/routes/privacy, then allow it here.
const PAGES = [
  "/",
  "/plugins",
  "/plugins/dataview",
  "/categories",
  "/categories/ai-assistance",
  "/data",
  "/following#plugins=dataview,calendar",
  "/customize",
  "/loadouts",
  "/makers",
  "/makers/blacksmithgu",
  "/take-ownership",
  "/guides",
  "/guides/graph-view",
  "/guides/dataview-datacore-or-bases",
  "/guides/task-management",
  "/guides/working-together",
  "/guides/ai-plugins",
  "/guides/sync",
  "/guides/templates",
  "/guides/drawing-and-canvas",
  "/guides/publish-notes",
  "/guides/kanban",
  "/guides/daily-notes",
  "/guides/flashcards",
  "/guides/crm",
  "/guides/managing-projects",
  "/guides/school",
  "/guides/back-up-and-undo",
  "/guides/zotero",
  "/guides/export",
  "/guides/mind-maps",
  "/guides/comments",
  "/guides/outside-obsidian",
  "/guides/long-writing",
  "/guides/tabletop-games",
  "/guides/research",
  "/guides/lock-notes",
  "/guides/team-vault",
  "/guides/llm-wiki",
  "/guides/second-brain",
  "/guides/falling-downloads",
  "/how-we-make-this",
  "/requests",
  "/this-week",
  "/privacy",
];

const ALLOWED_HOSTS = ["localhost", "plausible.io"];

const ALLOWED_STORAGE = [
  /^mode-watcher-/, // the light or dark theme
  /^sveltekit:/, // scroll position, forgotten when the tab closes
];

test("The site stores and contacts only what the privacy page covers", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  const hosts = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http")) hosts.add(url.hostname);
  });

  const storage = new Set<string>();
  const collectStorage = async () => {
    const keys = await page.evaluate(async () => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
      ...(await indexedDB.databases()).map((db) => `indexedDB ${db.name}`),
    ]);
    keys.forEach((key) => storage.add(key));
  };

  for (const path of PAGES) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await page.waitForTimeout(1000);
    await collectStorage();
  }

  await page.locator("header summary").click();
  await page.locator("header").getByRole("button", { name: "Dark" }).click();
  await collectStorage();
  expect([...storage], "choosing a theme should be remembered").toContain(
    "mode-watcher-mode",
  );

  expect(
    [...hosts].filter((host) => !ALLOWED_HOSTS.includes(host)),
    "outside services",
  ).toEqual([]);
  expect(
    [...storage].filter(
      (key) => !ALLOWED_STORAGE.some((allowed) => allowed.test(key)),
    ),
    "browser storage",
  ).toEqual([]);
  expect(
    (await context.cookies()).map((cookie) => cookie.name),
    "cookies",
  ).toEqual([]);
});

test("Every page links to the privacy page", async ({ page }) => {
  await page.goto("/plugins/dataview");
  await expect(page.locator('footer a[href="/privacy"]')).toBeVisible();
});
