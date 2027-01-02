import { test, expect } from "@playwright/test";
import fs from "fs";
import { guides } from "../src/lib/guides/guides";
import { basisOf, currentNote, fillLiveNote } from "../src/lib/guides/live";

const read = (file: string) =>
  JSON.parse(fs.readFileSync(`static/observatory/page-data/${file}`, "utf-8"));

const pluginIds = new Set(
  JSON.parse(
    fs.readFileSync("static/observatory/plugin-directory.json", "utf-8"),
  ).plugins.map((p: { id: string }) => p.id),
);
// Plugins that have left Obsidian's list still have a page
for (const id of Object.keys(
  JSON.parse(
    fs.readFileSync("static/observatory/departed-plugins.json", "utf-8"),
  ).plugins,
))
  pluginIds.add(id);

for (const guide of guides) {
  test(`${guide.slug}: links work and sources are listed`, async ({
    page,
  }) => {
    const response = await page.goto(`/guides/${guide.slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(guide.title);
    await expect(page.getByText(`Checked ${guide.checked}`)).toBeVisible();

    const links = await page
      .locator("article a")
      .evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
    for (const link of links) {
      expect(link).toMatch(/^(https:\/\/|\/|#)/);
      if (link.startsWith("#"))
        await expect(page.locator(`[id="${link.slice(1)}"]`)).toHaveCount(1);
      const plugin = link.match(/^\/plugins\/(.+)$/)?.[1];
      if (plugin) expect(pluginIds.has(plugin), link).toBe(true);
    }

    // Every link used as evidence in the text is also in the list at the end.
    // A link to one post in a forum topic counts as a link to the topic.
    const pageOf = (link: string) =>
      link
        .split("#")[0]
        .replace(/^(https:\/\/forum\.obsidian\.md\/t\/[^/]+\/\d+)\/\d+$/, "$1");
    const listed = new Set(
      (
        await page
          .locator(".sources a")
          .evaluateAll((all) => all.map((a) => a.getAttribute("href")!))
      ).map(pageOf),
    );
    const missing = links.filter(
      (l) => l.startsWith("https://") && !listed.has(pageOf(l)),
    );
    expect(missing).toEqual([]);
  });

  test(`${guide.slug}: fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/guides/${guide.slug}`);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  });
}

test("Every page links to how the site is made", async ({ page }) => {
  await page.goto("/guides");
  for (const guide of guides)
    await expect(
      page.locator(`main a[href="/guides/${guide.slug}"]`),
    ).toBeVisible();
  await page
    .locator("footer")
    .getByRole("link", { name: "How we make this" })
    .click();
  await expect(page.locator("h1")).toHaveText("How we make this");
});

test.describe("The guide to the fastest-growing categories", () => {
  const address = "/guides/fastest-growing-categories";

  test("shows every category, the biggest gain first", async ({ page }) => {
    await page.goto(address);
    const rows = page.getByTestId("live-categories").locator("tbody tr");
    await expect(rows).toHaveCount(read("home.json").categories.length - 1);
    const first = await rows.first().locator("th").innerText();
    await expect(page.locator(".lead")).toContainText(first);
  });

  test("leaves the paragraph out once it no longer holds", () => {
    const row = (id: string, from: number, to: number, times: number) => ({ id, name: id, from, to, times });
    const rows = [row("a", 0.1, 0.3, 4), row("b", 0.1, 0.2, 2), row("c", 0.3, 0.2, 1.5), row("d", 0.5, 0.3, 1.2)];
    const note = { end: "2027-01-01", basis: basisOf(rows), text: "[[b]] went to {{b.to}}." };
    expect(currentNote(note, rows, "2027-01-08")).toBe("[[b]] went to 20%.");
    expect(currentNote(note, rows, "2027-02-08")).toBeNull();
    expect(currentNote(note, [rows[1], rows[0], rows[2], rows[3]], "2027-01-08")).toBeNull();
    const fell = [...rows.slice(0, 3), row("d", 0.5, 0.3, 0.9)];
    expect(currentNote(note, fell, "2027-01-08")).toBeNull();
    expect(() => fillLiveNote("It tripled to 30%.", rows)).toThrow();
  });
});
