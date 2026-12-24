# Sharing and link previews

A link preview explains what is on the page and makes people want to click. Charts have share buttons, and a link can open a page at one chart and show that chart in its preview.

## How it fits together

- **Pictures** are drawn on request at `/og/<page>.png`, such as `/og/plugins/dataview.png` (`/og/home.png` for the homepage). `src/lib/cards/pages.ts` decides what each page shows, `charts.ts` draws the charts and `draw.ts` the words and the sky. The older `/og.png`, `/og/plugin/<id>.png` and `/og/category/<id>.png` keep working.
- **Tags** come from `PageMeta.svelte` alone. Every page uses it once, and nothing else may write an `og:` tag, because most apps take the first picture they find. A test checks this.
- **A chart has an address of its own**, such as `/plugins/dataview/chart/compare?view=rank&period=year`. The part after `#` never reaches a server, so it can't change a preview. `src/lib/share.ts` lists the charts, `src/lib/server/chart-link.ts` serves the page with the chart's own tags, and `ShareButton.svelte` scrolls to the chart. Search engines are told that it is the same page.
- **A link keeps what the reader picked**: the period, the view, the category, and the plugins on a comparison.
- **The fonts are in the code** (`src/lib/cards/fonts/`), because the server has none. Without them every word is missing. `scripts/cards/make-fonts.py` makes them.
- **Nothing from the networks is loaded.** The buttons for X, Bluesky and others are plain links, and the share menu sends nothing to anyone.

## Rules for a picture

- Lead with the most interesting chart of the page, large and from edge to edge, with the finding in words above it.
- Most people see it 400 to 500 pixels wide in a chat. Keep words few and at 22 pixels or more, except on small treemap tiles, and look at the picture at that size.
- Everything in it is real and explained, as on the page. The rules in [charts.md](charts.md#rules) apply.
- Every plugin gets the same treatment, ours too. A plugin that is too new for a chart is shown as a star among all the others.
- Say which day the numbers run through, because old previews stay in chats for years.

## To add a chart

1. Name it for its page in `src/lib/share.ts`.
2. Give it a picture in `PAGES` in `src/lib/cards/pages.ts`.
3. Put `<ShareButton chart="name" />` beside its heading, inside its `<section>` or an element with `data-chart`. Pass `choice` when the reader can pick a period or view, and read it back with `askedOf`.

`tests/share.spec.ts` then checks its link, picture and scrolling by itself, if its page is in the test's list.
