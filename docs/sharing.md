# Sharing and link previews

A link preview explains what is on the page and makes people want to click. Charts have share buttons, and a link can open a page at one chart and show that chart in its preview.

## How it fits together

- **Pictures** are drawn on request at `/og/<page>.png`, such as `/og/plugins/dataview.png` (`/og/home.png` for the homepage). `src/lib/cards/pages.ts` decides what each page shows, `charts.ts` draws the charts and `draw.ts` the words and the sky. The older `/og.png`, `/og/plugin/<id>.png` and `/og/category/<id>.png` keep working.
- **Two crawlers may not fetch pictures.** `static/robots.txt` keeps Amazonbot and PerplexityBot out of `/og/`, because each picture is drawn on request and they asked for nearly all of them. They may still read every page. Apps that show link previews are not affected.
- **Drawing can be switched off without a release.** `static/link-picture.png` is one ready-made picture without numbers. When the site has to use less of the server, a routing rule in the host's project settings sends every `/og/` address to it, and removing the rule brings the drawn pictures back. Pages and embeds are not affected. Keep that file where it is.
- **Tags** come from `PageMeta.svelte` alone. Every page uses it once, and nothing else may write an `og:` tag, because most apps take the first picture they find. A test checks this. When a page's title has extra words for search engines, give `preview` a short headline for chats.
- **A chart has an address of its own**, such as `/plugins/dataview/chart/compare?view=rank&period=year`. The part after `#` never reaches a server, so it can't change a preview. `src/lib/share.ts` lists the charts, `src/lib/server/chart-link.ts` serves the page with the chart's own tags, and `ShareButton.svelte` scrolls to the chart. Search engines are told that it is the same page.
- **The page's address follows what the reader changes on a chart**: the period, the view, the category, the plugins on a comparison, what is switched off in the key, and the place they zoomed to. Copying it from the browser is enough to share exactly that. It becomes the chart's own address with the change in it, and the page's address again once the chart is back to how the page opens. The link picture, "Share or embed" and the embed all start from it. `CHOICES` in `src/lib/share.ts` lists what an address can say. Search words stay after `#`, where no server sees them.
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
3. Put `<ShareButton chart="name" />` beside its heading, inside its `<section>` or an element with `data-chart`. Pass everything that the reader can change as `choice`, with nothing for what is usual, and read it back with `askedOf`. The button writes it to the address.
4. Draw every choice in `src/lib/cards/pages.ts` too: `asked.choice` holds them, and `asked.hide` what was switched off. A changed chart in a link picture is the page's own drawing, enlarged by `asPicture`.
5. Add the chart to `tests/chart-state.spec.ts`, which changes it, opens the address again and compares.

`tests/share.spec.ts` then checks its link, picture and scrolling by itself, if its page is in the test's list.

## Charts on other people's sites

People can embed any chart on their own sites and change it as they like, because every embed is a link back. They choose a look, and whether the chart stays live or is frozen on a day. The code can be changed freely, as long as the numbers stay ours.

- **The address** is the chart's own with `/embed` before it, such as `/embed/plugins/dataview/chart/compare?view=rank&look=focus`, and the same with `.png` for places without frames, such as a README. `src/lib/embed/options.ts` lists what it can say. People paste these addresses into pages we can't change, so **a name or value that has worked must keep working**: add, never rename or remove. That includes the names of looks.
- **One drawing for everything.** `src/lib/cards` draws link pictures and embeds from the same data as the pages. `drawing.ts` holds the size, colors and highlight of the picture being drawn. `looks/` holds one file per look, which sets colors, type and the frame, and never the numbers. Both looks are calm, because busier ones distract from the chart. `looks/calm.ts` draws like the charts on our pages. `site` keeps our chart colors and is the usual one. `focus` gives a color only to what matters. Keep new looks as calm. To add a look, add its file, list it in `looks/index.ts` and in `src/lib/embed/looks.ts`.
- **An untouched embed looks like the chart it came from**, because people choose it for what they saw on the page: the same form, colors, period, names and scale, in light and dark mode. Pages draw their charts in the browser and embeds are drawn on the server, so the code exists twice. When you change a chart on a page, change its twin too: `page-charts.ts` and `page-pictures.ts` name the component that each one copies, and lines and bands are in `charts.ts`. `onPage(…)` in `pages.ts` picks this drawing for embeds and the louder one for link pictures. `tests/embed-match.spec.ts` compares names and colors.
- **The site's mark** in embeds is `MARK` in `src/lib/cards/draw.ts`.
- **Live** charts follow the daily release. **Frozen** ones carry `on=2026-12-24`. The first request on that day saves the day's data files (not the picture) in our private storage, `frozen-charts/`, so a frozen chart can still change its look. A day on which nobody froze a chart can't be had later, and the frame says so. The menu loads the frozen chart before it lets anyone copy the code, which is what saves the day. The site can't reach that storage: `src/lib/server/frozen.ts` asks the keeper for a day and a file, and the keeper (`keeper/lib/frozen.ts`) fetches the file from the site itself, so only our own published files can ever be saved. What the site reads this way is never kept in the server's memory, where today's pages would find it.
- **The frame loads nothing from anyone else** and has no analytics, cookies or storage, because its readers never chose to visit us. The privacy page describes it. Links in it end in `ref=embed`, so visits from embeds can be counted once someone arrives here.
- **`frame-ancestors` is left out on purpose.** Even `*` shuts out Obsidian, whose notes live at `app://obsidian.md`. In `vercel.json`, `/embed/` has a header rule of its own, and all other pages still refuse to be framed.
- **The link back stands outside the frame**, visible, with our name and no search words. A link inside a frame counts for the frame, not for the page around it. Google's [spam policies](https://developers.google.com/search/docs/essentials/spam-policies) name keyword-rich or hidden links in widgets as spam, so never put search words in it or hide it.
- **Small screens** get layouts of their own. The server draws up to four for each shape, and the frame shows the one that fits its width.

`tests/embed.spec.ts` checks that every chart can be embedded, that the frame stays silent and that old code keeps its meaning.
