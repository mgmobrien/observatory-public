import { expect, test } from "@playwright/test";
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

  test("people write on the plugin's page, and GitHub gets their words", async ({
    page,
  }) => {
    for (const id of ["dataview", "system3-relay"]) {
      await page.goto(`/plugins/${id}`, { waitUntil: "networkidle" });
      const add = page.getByTestId("add-line");
      const post = add.getByRole("link", { name: "Post it with GitHub" });
      await add.getByRole("button", { name: /^I use / }).click();
      const why = add.getByLabel("What do you use it for, and why this one?");
      await expect(why).toBeFocused();

      // Nothing leaves the page while there is something to change
      const before = page.url();
      await add.getByRole("button", { name: "Post it with GitHub" }).click();
      await expect(add.getByText("Write a few words first.")).toBeVisible();
      await why.fill("See https://example.com for all of my reasons");
      await expect(
        add.getByText("Leave out links and email addresses."),
      ).toBeVisible();
      await why.fill("word ".repeat(60));
      await expect(add.getByText("Take out 19 characters.")).toBeVisible();
      expect(page.url()).toBe(before);
      expect(page.context().pages()).toHaveLength(1);

      const words = "Notes & tables <b>100%</b> + “más”?";
      await why.fill(words);
      await expect(add.getByTestId("line-preview")).toContainText(
        `Your GitHub name “${words}”`,
      );
      const use = new URL((await post.getAttribute("href"))!);
      expect(use.searchParams.get("why")).toBe(words);
      expect(use.href.startsWith(formFor("use", id))).toBe(true);

      await add.getByRole("button", { name: "I stopped using it" }).click();
      await add.getByLabel("What do you use instead?").fill("Bases");
      const stopped = new URL((await post.getAttribute("href"))!);
      expect(stopped.href.startsWith(formFor("stopped", id))).toBe(true);
      expect(stopped.searchParams.get("instead")).toBe("Bases");
    }
  });

  test("what someone writes is never counted with the click", async ({
    page,
    context,
  }) => {
    const sent: string[] = [];
    await page.addInitScript(() => {
      Object.assign(window, { __plausible: true });
    });
    await context.route("https://github.com/**", (route) =>
      route.fulfill({ body: "GitHub" }),
    );
    await page.route("https://plausible.io/api/event", (route) => {
      sent.push(route.request().postData()!);
      return route.fulfill({ status: 202 });
    });
    await page.route(/\/plugins\/dataview$/, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        "plausible.init({",
        "plausible.init({ captureOnLocalhost: true,",
      );
      await route.fulfill({ response, body });
    });
    await page.goto("/plugins/dataview", { waitUntil: "networkidle" });
    const add = page.getByTestId("add-line");
    await add.getByRole("button", { name: /^I use / }).click();
    const why = add.getByLabel("What do you use it for, and why this one?");
    // A press that stops at the advice isn't a start
    const early = add.getByRole("button", { name: "Post it with GitHub" });
    await early.click();
    await early.click({ button: "middle" });
    await why.fill("Secretwords are at https://example.com");
    await early.click();
    await expect(
      add.getByText("Leave out links and email addresses."),
    ).toBeVisible();
    await why.fill("Secretwords about my notes");
    await add.getByRole("link", { name: "Post it with GitHub" }).click();
    await expect
      .poll(() => sent.find((event) => event.includes("Outbound Link")))
      .toContain("template=1-use.yml&plugin=dataview");
    // Long enough for a second one to arrive
    await page.waitForTimeout(500);
    expect(
      sent.filter((event) => event.includes("Outbound Link")),
    ).toHaveLength(1);
    expect(sent.join()).not.toContain("Secretwords");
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
});
