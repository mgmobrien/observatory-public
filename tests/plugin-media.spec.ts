import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const media: Record<
  string,
  {
    license?: string;
    pictures?: Array<{ caption: string; width?: number; clip?: boolean }>;
    video?: { youtube: string; year: number };
  }
> = JSON.parse(readFileSync("src/lib/data/plugin-media.json", "utf8"));

const section = '[data-testid="plugin-media"]';
const isYouTube = (url: string) =>
  /youtube|ytimg|googlevideo|google\.com/.test(new URL(url).hostname);

test("Every picture is there, with a license that allows copying", () => {
  for (const [id, { license, pictures = [], video }] of Object.entries(media)) {
    const folder = `static/plugin-media/${id}`;
    expect(pictures.length || video, id).toBeTruthy();
    if (pictures.length) {
      expect(license, id).toMatch(/^(MIT|A?GPL 3\.0|MPL 2\.0|Apache 2\.0)$/);
      expect(existsSync(`${folder}/LICENSE.txt`), id).toBe(true);
    }
    pictures.forEach(({ caption, width, clip }, i) => {
      expect(caption && width, `${id} ${i + 1}`).toBeTruthy();
      for (const file of ["800.webp", "1600.webp"])
        expect(existsSync(`${folder}/${i + 1}-${file}`), `${id} ${file}`).toBe(
          true,
        );
      expect(existsSync(`${folder}/${i + 1}.mp4`), id).toBe(!!clip);
    });
    if (video) expect(video.youtube, id).toMatch(/^[\w-]{11}$/);
  }
});

test("A video contacts YouTube only after someone presses play", async ({
  page,
}) => {
  const requests: string[] = [];
  // Answered here, so the test doesn't depend on YouTube
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "player" }),
  );
  page.on("request", (request) => requests.push(request.url()));

  await page.goto("/plugins/realclaudian");
  const media = page.locator(section);
  await media.scrollIntoViewIfNeeded();
  await expect(media.locator("figure img")).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(requests.filter(isYouTube)).toEqual([]);

  await media.getByRole("button", { name: /^Play the video/ }).click();
  await expect(media.locator("iframe")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
  );
  await expect.poll(() => requests.filter(isYouTube).length).toBe(1);

  await media.getByRole("button", { name: /^Show the picture/ }).first().click();
  await expect(media.locator("iframe")).toHaveCount(0);
});

test("A clip is downloaded only after someone presses play", async ({
  page,
}) => {
  const clips: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".mp4")) clips.push(request.url());
  });
  await page.goto("/plugins/obsidian-outliner");
  const media = page.locator(section);
  await media.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  expect(clips).toEqual([]);
  await media.getByRole("button", { name: "Play the clip" }).click();
  await expect(media.locator("video")).toBeVisible();
  await expect.poll(() => clips.length).toBeGreaterThan(0);
});

test("A plugin without pictures shows no empty section", async ({ page }) => {
  await page.goto("/plugins/homepage");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(section)).toHaveCount(0);
});
