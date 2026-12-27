import { test, expect } from "@playwright/test";
import fs from "fs";
import { people, usesOfPlugin } from "../src/lib/loadouts/people";

const read = (file: string) =>
  JSON.parse(fs.readFileSync(`static/observatory/${file}`, "utf-8"));

// A plugin that left Obsidian's list keeps its page
const pluginIds = new Set([
  ...read("plugin-directory.json").plugins.map((p: { id: string }) => p.id),
  ...Object.keys(read("departed-plugins.json").plugins),
]);

for (const person of people) {
  test(`${person.name}: every line has a source and every plugin has a page`, async ({
    page,
  }) => {
    for (const line of [...person.uses, ...person.changes])
      expect(person.sources[line.source]?.url).toMatch(/^https:/);
    const linked = [
      ...person.uses.map((u) => u.plugin),
      ...person.changes.flatMap((c) => [c.fromPlugin, c.toPlugin]),
    ].filter(Boolean);
    for (const id of linked) expect(pluginIds.has(id), `${id}`).toBe(true);

    const response = await page.goto(`/loadouts/${person.id}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(person.name);
    await expect(page.getByText("Is this you?")).toBeVisible();
  });
}

test("The list links to everyone", async ({ page }) => {
  await page.goto("/loadouts");
  for (const person of people)
    await expect(
      page.locator(`main a[href="/loadouts/${person.id}"]`).first(),
    ).toBeVisible();
});

test("A plugin's page shows who uses it", async ({ page }) => {
  expect(usesOfPlugin("dataview").length).toBeGreaterThan(0);
  await page.goto("/plugins/dataview");
  await expect(
    page.getByTestId("who-uses-it").getByRole("link", { name: "Eleanor Konik" }).first(),
  ).toBeVisible();
});

test("An unknown person is not found", async ({ page }) => {
  const response = await page.goto("/loadouts/nobody");
  expect(response?.status()).toBe(404);
});
