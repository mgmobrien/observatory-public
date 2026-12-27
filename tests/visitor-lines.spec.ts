import { expect, test } from "@playwright/test";
import { firstListed } from "./listed";
import { formFor, linesByPlugin, readLines } from "../src/lib/visitor-lines";
import { whoUsesIt } from "../src/lib/who-uses-it";

const line = (more: object = {}) => ({
  plugin: "made-up",
  lane: "use",
  text: "I list my meeting notes in one table.",
  who: "someone",
  id: 7,
  date: "2026-12-25",
  issue: 5,
  ...more,
});
const plugins = {
  "made-up": { name: "Made Up", repo: "Maker/made-up", subcategories: ["a"] },
  rival: { name: "Rival", repo: "other-maker/rival", subcategories: ["a"] },
  apart: { name: "Apart", repo: "third/apart", subcategories: ["b"] },
};

test.describe("lines from visitors", () => {
  test("shows only lines that are fit to show", () => {
    expect(readLines([line()])).toHaveLength(1);
    for (const file of [null, {}, "x", [null], [[]], ["x"]])
      expect(readLines(file)).toEqual([]);
    for (const more of [
      { text: "word ".repeat(60) },
      { text: "" },
      { text: ["x"] },
      { text: "See https://evil.example" },
      { text: "Hi <img src=x>" },
      { text: "Turned \u202E around" },
      { lane: "problem" },
      { who: "../evil" },
      { who: "a b" },
      { since: "soon" },
      { since: ["2024"] },
      { instead: "x".repeat(61) },
      { date: "today" },
      { id: "7" },
      { issue: "5/../../evil" },
      { plugin: "x".repeat(200) },
      { plugin: "a b" },
    ])
      expect(readLines([line(more)]), JSON.stringify(more)).toEqual([]);
    expect(readLines([line(), line()])).toHaveLength(1);
    // Anything else in the file stays out of our data
    expect(readLines([line({ extra: "<script>", maker: "yes" })])).toEqual([
      line(),
    ]);
  });

  test("marks makers and people who make a rival, whatever they say", () => {
    const marks = (who: string) => {
      const [one] =
        linesByPlugin([line({ who })], plugins).get("made-up") ?? [];
      return [one.maker, one.rival];
    };
    expect(marks("maker")).toEqual([true, undefined]);
    expect(marks("Other-Maker")).toEqual([undefined, "Rival"]);
    expect(marks("third")).toEqual([undefined, undefined]);
    expect(linesByPlugin([line({ plugin: "constructor" })], plugins).size).toBe(
      0,
    );
  });

  test("counts people, but not makers", () => {
    const said = linesByPlugin(
      [
        line({ since: "2024-03" }),
        line({ id: 8, who: "maker", date: "2026-12-26" }),
        line({ id: 10, who: "other-maker", lane: "left" }),
        line({ id: 9, who: "left", lane: "left", instead: "Bases." }),
      ],
      plugins,
    ).get("made-up");
    const who = whoUsesIt(
      { id: "made-up", name: "Made Up" },
      null,
      "2026-12-25",
      said,
    );
    expect(who?.headline).toBe(
      "One person uses Made Up or speaks well of it, and one moved away from it.",
    );
    expect(who?.lanes.use.map(({ person }) => person?.name)).toEqual([
      "someone",
      "maker",
    ]);
    expect(who?.lanes.use[0].visitor?.more).toBe("Since March 2024.");
    expect(who?.lanes.left[0].visitor?.more).toBe("Now uses Bases.");
    expect(who?.lanes.left[0].sources[0].text).toBe("Their word, Dec 2026");
  });

  test("says so when only makers wrote", () => {
    const said = linesByPlugin(
      [line({ who: "other-maker", lane: "left" })],
      plugins,
    ).get("made-up");
    expect(
      whoUsesIt({ id: "made-up", name: "Made Up" }, null, "2026-12-25", said)
        ?.headline,
    ).toBe(
      "So far, only people who make Made Up or a similar plugin have written about it.",
    );
  });

  test("every plugin's page asks, and the form knows the plugin", async ({
    page,
  }) => {
    for (const id of ["dataview", "system3-relay"]) {
      await page.goto(`/plugins/${id}`);
      const add = page.getByTestId("add-line");
      await expect(add.getByRole("link", { name: /^I use / })).toHaveAttribute(
        "href",
        formFor("use", id),
      );
      await expect(
        add.getByRole("link", { name: "I stopped using it" }),
      ).toHaveAttribute("href", formFor("stopped", id));
    }
  });

  test("agents can read how, and the privacy page covers it", async ({
    page,
    request,
  }) => {
    const guide = await (await request.get("/loadouts.md")).text();
    expect(guide).toContain("### What do you use it for, and why this one?");
    await page.goto("/privacy#what-you-use");
    await expect(
      page.getByRole("heading", { name: "What you say you use" }),
    ).toBeVisible();
  });

  test("says that we make Relay where a plugin does the same job", async ({
    page,
  }) => {
    const words = page.getByText(
      "We make Relay, a plugin that does some of the same jobs.",
    );
    await page.goto(`/plugins/${firstListed("peerdraft", "vault-link", "fast-note-sync")}`);
    await expect(words).toBeVisible();
    await page.goto("/plugins/dataview");
    await expect(words).toHaveCount(0);
  });
});
