# Style guide

This covers every word a visitor reads: headlines, captions, chart labels, buttons, plugin guides and reports.

## Do not write in choppy, staccato sentences

They read as AI slop. Short sentences or fragments lined up for effect are the pattern to notice. Say the thought in one ordinary sentence, the way a person would say it aloud.

| Instead of | Write |
| --- | --- |
| 367 new plugins this week. The average was 373. | 367 new plugins this week, down from an average of 373 a week in the four weeks before |
| For tasks in Obsidian, start with Tasks. It is a close call | For tasks in Obsidian, we lean slightly toward starting with Tasks |
| 59 downloads. All downloads so far. Each stretch of the line is one version | 59 downloads since August 2026, with a new color for each version |
| That period didn't load. Please try again. | That period didn't load, so please try again. |
| Not counted yet. Claude Code asks for Markdown; Codex doesn't. | We don't count these yet, but we know that Claude Code asks for Markdown while Codex doesn't. |

Watch for these forms of it:

- A number or claim, a period, then a second short sentence that delivers the punch.
- Two or three clipped fragments in a row, such as "Fast. Free. Open."
- A setup and reveal, such as "The result? More downloads."

A short sentence is fine when it is a complete thought on its own. A label, a button or a table cell can be a fragment.

**One sentence under a title.** The line under a chart, card or page title is a single sentence, and says only what the title and the chart don't. Never put one together by joining parts with a period. A chart's large number needs `told` in `src/lib/cards`, which says the number and the finding in one sentence for the looks that don't show the number large.

`node scripts/gate/check-sentences.mjs` finds two sentences with 12 words or fewer between them, or three with 24 or fewer, in every component and string, and in our write-ups of plugins and categories, where quotes are left as they are. `tests/choppy-words.spec.ts` runs it, and also reads finished pages whose words don't change every night. If it stops you, join the sentences. Its list of exceptions is only for names, examples of notes and messages to paste to an assistant. It can't hear rhythm, so whoever reviews a change also reads every new caption, subtitle and intro.

**Leave it out.** Every sentence costs the reader time, so a page doesn't explain what someone can see or will find out by trying. Charts have no paragraph below them. See "Let the chart speak for itself" in [charts.md](charts.md).

**Say it in the words people use.** A headline, a chart label or a link preview is often read alone, in a chat, by someone who has never seen the site.

| Instead of | Write |
| --- | --- |
| Downloads in seven days | Weekly downloads |
| Downloads of Dataview, version by version | Weekly downloads of Dataview |
| Weekly downloads, as a multiple of a typical week in the 3 months before | Growth in weekly downloads, where 1× is a typical week in the 3 months before |
| Downloads added up since November 3 | Total downloads since November 3 |

- A headline names one thing. How the chart is cut or colored goes in the line under it, never after a comma in the headline.
- The line under it doesn't repeat the headline.
- Name what is counted and how often: weekly, daily or total. How a point is worked out belongs in the help beside a chart, if anywhere.

To check a page, read its text aloud. If it sounds like an advertisement or a drum beat, join the sentences with the word that connects them, such as "because", "but", "while" or "up from".

## Don't tell agents to ask for permission

When a page, a Markdown file, an error or a prompt to paste speaks to an AI agent, say how to do something and what its limits are. Never tell the agent to show its person the words first, ask for permission or wait for a yes, because people and their agents settle that between them. `tests/agent-words.spec.ts` looks for the common ways of saying it on the page for agents and in `llms.txt`.

## Links must look like links

Black text that only shows itself as a link under the pointer makes a page feel like a printed report. Every page should make it plain where a visitor can go next.

- **A link in text, a list or a table** is green: the `text-link` class.
- **A row that is plainly a menu** can be gray, so that it stays quieter than what it belongs to: the breadcrumbs, the footer, and the subcategories on a category's card, whose name is the green link.
- **Something to pick**, such as a plugin or a category, is a row or block that lights up under the pointer and can be clicked anywhere: `link-card` with `cover-link` on its main link.
- **A link that leaves the site** shows a small arrow after its last word. `globals.css` adds it to every link to another host, with words for screen readers, so never add an icon or “opens GitHub” by hand. Links inside the site never have one, and neither does a chart or a mark in it that is itself a link: give that `data-mark`.
- **The next step** is a button that says where it goes, such as "See the newest plugins": `link-button`, and `link-button-main` for at most one per section.
- **When a page names a plugin or category, link it.** Link a maker who has a page as well: print names from our data with `MakerName.svelte`, which leaves the others as plain text. A name inside a button or a search result stays text, because links can't be nested. Don't use the link green for text that can't be clicked, except for numbers and marks in charts.

The classes are in `src/styles/globals.css`.

## One thing leads, and every part has a start

A page is easy to read when someone can tell at a glance what matters most and where each part begins.

- **One thing leads on every page.** Its name is the largest text on it. Below it come one line or a few facts, and then the first chart or list.
- **`page-part` marks where a large part of a page starts:** wide open space and one long line, without a box. Inside a part, keep the heading, its controls and its chart close together. A page with parts in it uses nothing else to separate them.
- **Say everything once.** Before adding a number or a list, look for it elsewhere on the page. Cut what repeats, and keep the real content.
- **Charts that answer different questions about the same thing share one place,** as the Downloads, Versions and Compare views of a plugin do. A link to any of them opens its view.
- **The bar at the top holds five links at most** (`pinned` in `src/lib/navigation.ts`), with the search and the menu. Everything else is in the menu, with names only.
- **Controls are quieter than what they control.** The share button is an icon, and its words are for screen readers. A button that shows the rest of a list stands at the end of that list.
- **A long list shows its start.** `LongList.svelte` hides everything past a limit behind "Show all" at its end. The whole list stays in the page's HTML, for search engines, agents and browsers without scripts.

## The sky behind the pages

There is a gentle sky behind the whole site: stars and a trace of northern lights in dark mode, a little of the daytime sky in light mode, never the same twice and always very subtle. Nobody should notice it moving. `src/lib/sky/` draws it.

- **It moves too slowly to see,** about one pixel in ten seconds, and is drawn once a second. With reduced motion it stands still, and it is left out of print and high-contrast modes.
- **The sky belongs to the page and scrolls with it,** like looking up from the ground: the horizon is at the footer and the top of the page is high in the sky. It lags behind the page a little (`PARALLAX`), except near the footer, so that no star slides behind the hills. Only the piece around the screen is drawn, because a picture as high as a long page would take far too much memory.
- **Light mode follows the visitor's own time of day:** rosy near sunrise, blue at noon, peach at sunset and pale lavender at night. The hour comes from their clock, and sunrise and sunset from the main city of their time zone (`daylight.ts`). It is all worked out in the browser. Never ask for a location or send one for this.
- **Every visit gets another amount of thin cloud,** from none to `MOST_CLOUD`. White cloud cannot be seen on a sky that is nearly white, so the sky between the wisps turns a little bluer as well.
- **The night sky is the real one, and nothing in it may be made up.** The stars, the Milky Way, the moon and the space station stand where they are above the main city of the visitor's time zone at that moment (`heavens.ts`), and each visit looks in another direction. The horizon is at the hills. Only the northern lights are free.
- **Every visit gets another amount of stars,** from the fewest (`ROOM_PER_STAR`) to 100 times as many. About 20 times is the usual, hardly anyone gets the fewest, and one visit in 100 gets the most (`USUAL_STARS`, `SPREAD`). It stays the same while someone goes from page to page.
- **No single star gets brighter or larger than it is now.** Stronger ones draw the eye away from the page.
- **The International Space Station crosses the sky only when it really passes,** for a few minutes at a time, and a visit that begins then looks its way. Its path comes from NASA every night (`scripts/sky/station-path.py`, `static/sky/station.json`) and is served by our own site. A day without a path has no station. Another satellite needs a path from its operator, and must be bright enough for people to see. No Starlink.
- **The moon is a sharp picture of its real face, with its true phase and tilt,** 52 pixels wide. A blurry one looks like a mistake, and so does a small gray one with too much contrast. It shows only while it is up, only in dark mode, and only in an empty margin beside the page, so never on a phone.
- **A click on the moon opens a good plugin that few people have found,** another one each time (`MoonButton.svelte`). Nothing on the page says so: the pointer and a faint light are the only hint, and one quiet line on the plugin's page gives the reason. The moon turns once around on the way, past its real far side. Its light and shadow stay where they are, and with reduced motion it stands still.
- **The plugins behind the moon are in `src/lib/data/little-known-plugins.json`.** Each has at least half again as many GitHub stars as is usual for its downloads, and someone read what it does before it went in. The numbers in `src/lib/little-known.ts` drop a plugin by themselves once it is well known, archived or a year without a change. To add one, read its README, and leave out what is unfinished, risky or only useful with one company's service. No plugin gets in as a favor.
- **It never delays a page.** Its code (about 11 KB) and, in dark mode, a file of stars are fetched after the page has loaded, and until then the background is a plain color. A visit fetches the smallest file that is enough: 48 to 200 KB for nine in ten visits, and 473 KB for those with the most stars.
- **The navigation stands on the open sky at the top of a page,** and glass comes in behind it as soon as someone scrolls. Its words use `text-muted-foreground`, which is measured on the sky.
- **The footer stands on the ground.** The sky ends at a horizon of low hills, and under it is one plain color without stars, nearly black in dark mode and a pale gray-green in light mode. Keep it that quiet.
- **Most things stand straight on the sky, and a box is the exception.** Otherwise a page becomes a wall of boxes. Headings, space and thin lines hold a page together. A chart, a table or a list gets no box, whatever stands next to it.
- **A box (`pane`) is only for a form to write in and for what floats over the page,** such as a menu or a tooltip. Its color is `--card`, and it lets nothing through. Boxes are never nested.
- **Buttons, switches and filters have no box either.** A `link-button` is plain green text that lights up under the pointer, and only `link-button-main` is filled. In a switch (`SegmentedControl`), a line under the word shows what is on. Two switches beside each other need `gap-x-10`, or they read as one. A field to type in keeps its outline.
- **Something to pick is a `link-card`:** a thin line above it and no box. It lights up under the pointer, a little beyond its text, so leave at least `gap-x-8` between two of them.
- **Marks that need an outline take the color of what they stand on** (`ring-ground`, `stroke-ground`), which is the page, or the pane around them.
- **Stars are about one pixel wide and much dimmer than any mark in a chart,** so that nobody takes one for data. Keep chart dots at 8 pixels or more.
- **Small gray text and green links have to stay readable on every part of the sky, at every hour.** The colors in `daylight.ts` are already as deep as that allows. `tests/backdrop.spec.ts` measures it.
- **A table has no line under its last row.** `globals.css` takes care of that.
