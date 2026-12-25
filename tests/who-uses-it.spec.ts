import { expect, test } from "@playwright/test";
import type { PluginProfile, Voice } from "../src/lib/plugin-profile";
import { prepareVoices, whoUsesIt } from "../src/lib/who-uses-it";

type Stored = NonNullable<PluginProfile["voices"]>;

const TODAY = "2026-12-24";
const voice = (
  claim: string,
  urls: string[],
  more: Partial<Voice> = {},
): Voice => ({
  claim,
  people: urls.length,
  sources: urls.map((url) => ({
    url: `https://example.com/${url}`,
    date: "2026-03-01",
    kind: "blog",
  })),
  ...more,
});
const who = (people: number, voices: Partial<Stored>) =>
  whoUsesIt(
    { id: "made-up", name: "Made Up" },
    prepareVoices({
      praise: [],
      complaints: [],
      knownProblems: [],
      switchedFrom: [],
      switchedTo: [],
      usedBeside: [],
      people,
      newestSourceDate: "2026-03-01",
      ...voices,
    }),
    TODAY,
  );

test.describe("Who uses it", () => {
  test("counts someone who left only there, even when they also praised it", () => {
    const result = who(5, {
      praise: [voice("Good", ["a", "b", "c"])],
      switchedTo: [voice("Left", ["c", "d"])],
      knownProblems: [voice("Slow", ["d", "e"])],
    });
    expect(result?.headline).toBe(
      "Two people use Made Up or speak well of it, two moved away and one had a problem or a complaint.",
    );
    const dots = (lane: "use" | "left" | "problem") =>
      result?.chart?.lanes[lane].flat().map(({ href }) => href.slice(-1));
    expect(dots("use")).toEqual(["a", "b"]);
    expect(dots("left")).toEqual(["c", "d"]);
    expect(dots("problem")).toEqual(["e"]);
    expect(
      result?.chart?.lanes.left.flat()[0].lines.map(({ text }) => text),
    ).toEqual(["Left", "Good"]);
  });

  test("counts one person with two posts once", () => {
    expect(
      who(1, { praise: [voice("Good", ["a", "b"], { people: 1 })] })?.headline,
    ).toBe(
      "One person uses Made Up or speaks well of it, and we found nobody who moved away.",
    );
  });

  test("says when there are only problems, and draws no chart of them", () => {
    const result = who(6, {
      knownProblems: [voice("Slow", ["a", "b", "c", "d", "e", "f"])],
    });
    expect(result?.headline).toBe(
      "The six people we found writing about Made Up all had a problem or a complaint.",
    );
    expect(result?.chart).toBeNull();
  });

  test("never hides a problem from the headline", () => {
    const praise = [voice("Good", ["a", "b"])];
    expect(
      who(2, { praise, knownProblems: [voice("Slow", ["b"])] })?.headline,
    ).toBe(
      "Two people use Made Up or speak well of it, and one of them also had a problem or a complaint.",
    );
    const result = who(3, {
      praise,
      usedBeside: [voice("Clashed", ["c"], { trouble: true })],
    });
    expect(result?.headline).toBe(
      "Two people use Made Up or speak well of it, and one had a problem or a complaint.",
    );
    expect(result?.lanes.problem.map(({ text }) => text)).toEqual(["Clashed"]);
  });

  test("says when few people wrote about it", () => {
    const result = who(3, { praise: [voice("Good", ["a", "b", "c"])] });
    expect(result?.note).toBe(
      "That is only three people, most recently in March 2026, so it may not be typical.",
    );
    expect(result?.chart).toBeNull();
  });

  test("puts serious open problems first and what nobody confirmed last", () => {
    const result = who(4, {
      knownProblems: [
        voice("Slow", ["a"]),
        voice("Lost notes, never confirmed", ["b"], {
          serious: true,
          status: "unknown",
        }),
        voice("Lost notes, fixed", ["c"], { serious: true, status: "fixed" }),
        voice("Lost notes", ["d"], { serious: true, status: "open" }),
      ],
    });
    expect(result?.lanes.problem.map(({ text }) => text)).toEqual([
      "Lost notes",
      "Slow",
      "Lost notes, fixed",
      "Lost notes, never confirmed",
    ]);
  });

  test("shows a maker who uses their own plugin without counting them", () => {
    const result = whoUsesIt(
      { id: "permalink-opener", name: "Permalink Opener" },
      null,
      TODAY,
    );
    expect(result?.headline).toContain("only found its maker");
    expect(result?.lanes.use[0].text).toMatch(/^makes it, and uses it to/);
  });

  test("tells what someone with a page here wrote once, and counts them once", () => {
    const url = "https://curtismchale.ca/2025/12/29/my-2026-obsidian-setup/";
    const voices = prepareVoices({
      praise: [
        {
          claim: "Best tool",
          people: 1,
          sources: [{ url, date: "2025-12-29", kind: "blog" }],
        },
      ],
      complaints: [],
      knownProblems: [],
      switchedFrom: [],
      switchedTo: [],
      usedBeside: [],
      people: 1,
      newestSourceDate: "2025-12-29",
    });
    const result = whoUsesIt(
      { id: "smart-random-note", name: "Smart Random Note" },
      voices,
      TODAY,
    );
    expect(result?.headline).toMatch(/^One person uses/);
    expect(result?.lanes.use.map(({ person }) => person?.name)).toEqual([
      "Curtis McHale",
    ]);
  });

  test("counts someone with a page here who left with those who left", () => {
    const url = "https://curtismchale.ca/2025/12/29/my-2026-obsidian-setup/";
    const voices = prepareVoices({
      praise: [],
      complaints: [
        {
          claim: "Slow",
          people: 1,
          sources: [{ url, date: "2025-12-29", kind: "blog" }],
        },
      ],
      knownProblems: [],
      switchedFrom: [],
      switchedTo: [],
      usedBeside: [],
      people: 1,
      newestSourceDate: "2025-12-29",
    });
    const result = whoUsesIt(
      { id: "obsidian-kanban", name: "Kanban" },
      voices,
      TODAY,
    );
    expect(result?.headline).toMatch(/^One person moved away from Kanban/);
  });

  test("moves someone who stopped using it to those who left", () => {
    const result = who(3, {
      praise: [voice("Good, but no longer used", ["a"], { left: true })],
      complaints: [voice("Not needed", ["b"], { left: true })],
      knownProblems: [voice("Slow", ["c"])],
    });
    expect(result?.headline).toBe(
      "Two people moved away from Made Up, and one had a problem or a complaint.",
    );
  });

  test("still draws a post that is newer than our data", () => {
    const urls = ["a", "b", "c", "d", "e"];
    const praise = voice("Good", urls);
    praise.sources[4].date = "2027-01-02";
    expect(who(5, { praise: [praise] })?.chart?.lanes.use.flat()).toHaveLength(
      5,
    );
  });

  test("is left out when we know of nobody", () => {
    expect(
      whoUsesIt({ id: "made-up", name: "Made Up" }, null, TODAY),
    ).toBeNull();
  });

  test("a mark says who, when and what, and there are no stars", async ({
    page,
  }) => {
    await page.goto("/plugins/dataview");
    const section = page.getByTestId("who-uses-it");
    await expect(
      section.getByRole("heading", { name: "Who uses Dataview" }),
    ).toBeVisible();
    const konik = section.getByRole("button", {
      name: "Eleanor Konik, July 2025",
    });
    // The page can take a click before its script has started
    await expect(async () => {
      await konik.click();
      await expect(konik).toHaveAttribute("aria-pressed", "true", {
        timeout: 500,
      });
    }).toPass();
    const picked = section.getByTestId("who-picked");
    await expect(picked).toContainText("Eleanor Konik");
    await expect(picked).toContainText("moved to Bases");
    await expect(
      picked.getByRole("link", { name: "Read the post" }),
    ).toHaveAttribute("href", /^https:\/\/www\.eleanorkonik\.com\//);
    await expect(section).not.toContainText("★");
  });

  test("fits a phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const id of ["dataview", "obsidian-excalidraw-plugin"]) {
      await page.goto(`/plugins/${id}`);
      await expect(page.getByTestId("who-uses-it")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(0);
    }
  });

  test("says who makes Relay", async ({ request }) => {
    const ours = "is made by System 3, which also makes this site.";
    expect(
      await (await request.get("/plugins/system3-relay")).text(),
    ).toContain(`Relay ${ours}`);
    expect(
      await (await request.get("/plugins/obsidian-git")).text(),
    ).not.toContain(ours);
  });
});
