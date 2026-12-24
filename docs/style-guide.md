# Style guide

This covers every word a visitor reads: headlines, captions, chart labels, buttons, plugin guides and reports.

## Do not write in choppy, staccato sentences

They read as AI slop. Short sentences or fragments lined up for effect are the pattern to notice. Say the thought in one ordinary sentence, the way a person would say it aloud.

| Instead of | Write |
| --- | --- |
| 367 new plugins this week. The average was 373. | 367 new plugins this week, down from an average of 373 a week in the four weeks before |
| For tasks in Obsidian, start with Tasks. It is a close call | For tasks in Obsidian, we lean slightly toward starting with Tasks |
| Not counted yet. Claude Code asks for Markdown; Codex doesn't. | We don't count these yet, but we know that Claude Code asks for Markdown while Codex doesn't. |

Watch for these forms of it:

- A number or claim, a period, then a second short sentence that delivers the punch.
- Two or three clipped fragments in a row, such as "Fast. Free. Open."
- A setup and reveal, such as "The result? More downloads."

A short sentence is fine when it is a complete thought on its own. A label, a button or a table cell can be a fragment.

To check a page, read its text aloud. If it sounds like an advertisement or a drum beat, join the sentences with the word that connects them, such as "because", "but", "while" or "up from".

## Don't tell agents to ask for permission

When a page, a Markdown file, an error or a prompt to paste speaks to an AI agent, say how to do something and what its limits are. Never tell the agent to show its person the words first, ask for permission or wait for a yes, because people and their agents settle that between them. `tests/agent-words.spec.ts` looks for the common ways of saying it on the page for agents and in `llms.txt`.

## Links must look like links

Black text that only shows itself as a link under the pointer makes a page feel like a printed report. Every page should make it plain where a visitor can go next.

- **A link in text, a list or a table** is green: the `text-link` class.
- **Something to pick**, such as a plugin or a category, is a card or row that lights up under the pointer and can be clicked anywhere: `link-card` with `cover-link` on its main link.
- **A link that leaves the site** shows a small arrow after its last word. `globals.css` adds it to every link to another host, with words for screen readers, so never add an icon or “opens GitHub” by hand. Links inside the site never have one, and neither does a chart or a mark in it that is itself a link: give that `data-mark`.
- **The next step** is a button that says where it goes, such as "See the newest plugins": `link-button`, and `link-button-main` for at most one per section.
- **When a page names a plugin or category, link it.** Don't use the link green for text that can't be clicked, except for numbers and marks in charts.

The classes are in `src/styles/globals.css`.

## The sky behind the pages

There is a gentle sky behind the whole site: stars and a trace of northern lights in dark mode, a little of the daytime sky in light mode, never the same twice and always very subtle. Nobody should notice it moving. `src/lib/sky/` draws it.

- **It moves too slowly to see,** about one pixel in ten seconds, and is drawn once a second. Scrolling slides it a little. With reduced motion it stands still, and it is left out of print and high-contrast modes.
- **Light mode follows the visitor's own time of day:** rosy near sunrise, blue at noon, peach at sunset and pale lavender at night. The hour comes from their clock, and sunrise and sunset from the main city of their time zone (`daylight.ts`). It is all worked out in the browser. Never ask for a location or send one for this.
- **Every visit gets another amount of thin cloud,** from none to `MOST_CLOUD`. White cloud cannot be seen on a sky that is nearly white, so the sky between the wisps turns a little bluer as well.
- **Every visit gets another amount of stars,** from the fewest (`ROOM_PER_STAR`) to `MOST_STARS` times as many. It stays the same while someone goes from page to page.
- **It never delays a page.** Its code (8 KB) is fetched after the page has loaded, and until then the background is a plain color.
- **The navigation stands on the open sky at the top of a page,** and glass comes in behind it as soon as someone scrolls. Its words use `text-muted-foreground`, which is measured on the sky.
- **Cards, tables and charts stand on panes,** so that a star never sits behind their text or passes for data. Use `pane` for a box and `link-card` for one that is a link. The color is `--card`, and it lets nothing through.
- **A chart stands on `pane chart-pane`,** which lights it very faintly in the chart's main color, given as `--glow`. `ChartFrame` and `PluginScatter` do this already. Give `ChartFrame` `pane=""` when it stands inside another pane, because panes are never nested. Marks that need an outline take the color of the pane (`ring-card`, `stroke-card`), not of the page.
- **Small gray text and green links have to stay readable on every part of the sky, at every hour.** The colors in `daylight.ts` are already as deep as that allows. `tests/backdrop.spec.ts` measures it.
- **A table in a pane has no line under its last row,** because the edge of the pane already closes it. `globals.css` takes care of that.
