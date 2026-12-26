# Charts

What the charts on Observatory are for, how they are built, and what to watch for in the numbers. Read this before you add or change one.

## Rules

- Every position, size and color stands for something real, and a color is explained beside the chart. Never spread dots out sideways to stop them from overlapping, and never color marks only because they carry a label.
- A chart shows what its name says. A chart of movers is sized by the movement, not by the total.
- **Lead with a period, not a lifetime total.** Lifetime totals are a vanity number. They stay available as "All time" and "Running total".
- **It has to make sense at a glance** to someone who has never seen the site. If a chart needs a legend full of statistics or a paragraph below it, use real plugins with names and numbers, or leave it out.
- **Let the chart speak for itself.** No paragraph below a chart, and none that says how to click, drag or zoom, what the chart shows anyway, or who makes a plugin in it. Fix a chart that needs one. When people would misread a number without a word of warning, such as downloads that include updates, put that one sentence into `HelpTip.svelte`, the small question mark beside the share button. It opens under the mouse, on a tap and from the keyboard.
- **Put the key above the chart, never below it.** Everything someone needs to read a chart, such as what a color or a mark means, which line is which and what period it covers, stands directly above it and shows a sample of the mark, so that on a phone it is on the screen together with the chart. Use `ChartKey.svelte`.
- **A name in the key shows and hides its line.** Every item that stands for a part of the chart is a button, on every chart with several of them, and the scale follows what is left. `ChartKey.svelte` does it, and `KeyToggle.svelte` is the same button without the name, for a list where the name is a link to the plugin. Items that only explain a color are marked `fixed`.
- **Offer a choice of period** wherever another period would answer a question that people have, and always say which one is shown. Use `RangePicker.svelte` with the ranges of `src/lib/downloads/series.ts`, so that the names are the same everywhere. A page holds only the period it opens with, and fetches the longer ones when someone picks one.
- **Leave a chart out when it would be one or two blocks**, as for a plugin that is a few days old.
- **Say the finding in words** above the chart, with the change from the period before.
- **Draw what a change is measured against.** "Down 13%" beside a line that rises within the week looks like a mistake. A chart that states a change also shows the period before: as the first half of the date axis where there are several lines, with a thin vertical line between the two and their names above (`split` in `ChartFrame.svelte`), or as a gray line over the bars of one plugin. Give the earlier number too, as in "down 13% from 68,897".
- **Never lay a shaded box over a part of a chart.** People take it for a fault. `ChartFrame.svelte` draws a thin vertical line at each new year, and a period that needs explaining is named in words.
- **One color scale for changes, everywhere.** `changeTone` in `src/lib/downloads/change.ts` makes the color stronger with the size of the change, so 3% is faint and 34% is strong. From three months on it takes three times the change, because most plugins change by more than 30% over so long. Put `ChangeScale.svelte` above every chart that uses it. It explains the colors and says what the typical plugin did in that period, worked out from the data, because in most weeks more plugins fall than rise.
- **Take every change from `compared` in `src/lib/downloads/series.ts`**, and word it with `change.ts`. It leaves a day out of both periods when either one wasn't counted, or when a one-day jump looks like a correction. Never divide two sums yourself.
- **Draw the chart on the server** as plain HTML and SVG, so it appears with the page and works without scripts. `src/lib/downloads/` holds the shared parts.
- **Never load a large file for a chart.** `scripts/generate-page-data.ts` prepares the few numbers that a page draws.
- **Check a small plugin, a new one and a phone.** The median plugin has about 500 downloads in total. A page that works for Dataview can be empty for most of the others.
- **Vary the kind of chart**, and pick the one that suits the question. Treemaps, lines, sparklines, scatter plots, histograms, and pies with a few parts all work well here. Don't lead a page with a bubble chart or rows of gray bars.
- **Give every page a person reads something visual**, not only text and links.
- **Give every chart a share button** and a picture for its link, as [sharing.md](sharing.md) describes.
- **Name the maker** of a chart that someone outside sent, with a line in `src/lib/chart-credits.ts`. The name then stands beside the share button and in every embed.
- **Make marks links** when each stands for a plugin.
- **Answer the pointer, always.** Every chart on the site responds when someone points at it. Pointing shows the date and the value and marks the spot, a tap does the same on a phone, and the arrow keys do it from the keyboard. A `title` attribute is not enough, because it is slow and never shows on a phone. See [Pointing at a chart](#pointing-at-a-chart).
- **Say which line is pointed at.** Someone who points at a green line wants to know which plugin it is, and shouldn't have to look for the same green in a list. On every chart with several lines or bands, the one pointed at is drawn stronger while the others fade, its name stands beside it, and its row in the box of numbers is marked. See [Pointing at a chart](#pointing-at-a-chart).
- **Lead somewhere when there is an obvious place to go.** A small chart opens the full one at that week, and a release opens its notes. The tip says where a click leads.
- **At most eight lines**, in the colors of `src/lib/downloads/colors.ts`, which were checked for color blindness in light and dark mode. Always list the names beside the chart.

## Growth by version

`VersionChart` draws it and `src/lib/version-line.ts` decides which version was the newest on which day.

- A version starts on the day GitHub gives for its release. When that is missing, or later than the day we first saw the version, the first day we saw it counts instead. Projects that moved have all their releases dated to the move.
- Versions marked as early on GitHub never start a color, and neither does an old version that comes back into Obsidian's counts.
- With more than 24 colors, versions are grouped by the first two parts of their number, such as 2.3. A group that would fill most of the chart is shown version by version. Choosing a group zooms in on it.
- Versions that Obsidian no longer counts keep the downloads they had, as in the chart above it.
- "Downloads in that time" are all of the plugin's downloads while a version was the newest, also those of older versions. Obsidian's daily counts for each single version are in `obsidian-plugins-downloads/`, back to October 2020, but no chart uses them.

## Pointing at a chart

Don't write new pointer code. `src/lib/downloads/pointing.ts` handles the mouse, touch and the keyboard for all of these:

| Use | For |
| --- | --- |
| `ChartFrame.svelte` | A large chart with a grid and a date axis. `spots` puts dots on its lines, and `choose` makes values clickable |
| `PointChart.svelte` | Any smaller chart. Give it where the values stand, what to say about each, and where a click leads |
| `Sparkline.svelte` | The small line beside a name |
| `tipFor` | Marks that are links of their own, such as tiles, dots and the bars of a short list. Set `tap` when the marks don't show all of it themselves |

- For a chart with several lines, give each of the `spots` of `ChartFrame.svelte` an `id` and a `name`, bind `pointed`, and draw that line stronger than the others. `stacked` does the same for bands. `PointChart.svelte` takes `lines` for it. List the numbers with `LineRows.svelte`, which marks the row. The up and down arrow keys go from line to line.
- Fade marks with `transition-[fill-opacity,stroke-opacity]`, never `transition-opacity`. The charts are stretched to fit, and while a mark's whole opacity changes, browsers draw it as a blurred block without its line.
- When the marks don't stand in a row, as in the sky at the top of `/plugins`, give the `pointing` action a `find` that says which one is at a point.
- The sky is drawn on a canvas, because 12,000 elements would make the page slow. The page holds only the heights (24 KB), and the names (195 KB compressed) are fetched the first time someone points at it.
- **With a mouse, the box is only information.** The mark itself is the link, and nothing in the box looks like one, because it is gone before a mouse gets there. After a tap on the sky at the top of `/plugins`, the whole box is the link, since a finger can't hit the same small dot twice. Set `href` in the text of the tip for that.
- **In a picture full of marks, the box keeps out of the way.** In the sky, it closes while the mouse hurries, opens once the mouse slows down, and stands on the side that the mouse comes from. Give `placeTip` a `side` for that. The ring around the plugin follows at once.
- On a phone, the first tap shows the value and the second one follows the link. Marks that already show their name and number, such as the bars of a short list, follow the link on the first tap.
- `#downloads-2026-08-18` at the end of a plugin page's address marks that week in its main chart. Make it with `weekLink`.
- Charts that repeat in a long list are `listed`: the keyboard skips them, since a stop at each of 50 lines would be in the way. The name beside them has to lead to a page with the same numbers.
- Show exact values. If the page doesn't have them, prepare them in `scripts/generate-page-data.ts`.

## What counts as growing

The homepage's "Fastest growing" compares a typical week in the period, the median, with one in the period before.

- A plugin needs 500 downloads a week in the period before, or 100 inside a category. A small category with fewer than three such plugins tries 50 and then 25. The page always says which number applies.
- The rise has to last: the typical week and the newest one are both at least 5% above the period before. An average would let one short spike lead the list, and one jump or a wave that is over doesn't count.
- Days without a count are left out of both periods, as everywhere. A correction by Obsidian is one jump, so it hardly moves the median.
- The gray line shows all plugins of the category together, so that a rise can be told apart from one that everybody had.

### Growth and new plugins over all time

All time has no period before it, and over all time every plugin was new once. So the two views ask something slightly different there.

- **Fastest growing** compares a typical week in a plugin's first three months in our records with one in the last three. The rise has to last, by the same rule as above. A plugin needs 100 downloads a week at the start, also among all plugins, because Obsidian was small when the oldest ones began. Points are averages of four weeks, since single weeks jump with every new version. There is no gray line: all plugins together mostly grew because there are more of them.
- **New plugins** compares how plugins started: downloads in the first three months, each line from the plugin's own first day. The most downloaded of all plugins that were ever new would only repeat "Most downloaded". A plugin that got more than a quarter of those downloads, and at least 1,000, on one day is left out, because that is a jump in the counts.
- When one new plugin has more than three times the downloads of the next, in any period, the scale fits the others. Its line leaves the chart at the top, and a label there says how far it goes (`offScale`). Otherwise the other lines lie flat along the bottom.
- The list of categories shows total downloads beside "Fastest growing", because categories grew mostly by getting more plugins.

## All downloads

"All downloads" on the homepage is one line for every plugin together, or for every plugin of a category. `src/lib/downloads/all-downloads.ts` adds it up.

- **Plugins that have left Obsidian's list count** for the time they were in it, so its numbers are a little higher than the sums of listed plugins elsewhere (about 2% over three months, 7% over all time). The list of categories shows the same numbers while this view is open.
- **The change includes new plugins,** because the question is how much people download altogether. The changes of categories elsewhere compare only plugins that were there in both periods.
- **A plugin's missed day or one-day jump** takes the average of its days around it, or the line would fall whenever Obsidian missed a day for many plugins. That adds up to 5% in the summer of 2026, so the sum above the chart is rounded.
- **No explanations stand beside it.** `MOMENTS` in `notes.ts` puts a small ring on the line where it moved for a reason that is not people, and pointing there says what happened.

## Where a plugin page leads

A plugin page should make people want to go on to other plugins, with charts and not only lists. `src/lib/next-plugins.ts` chooses the plugins, and `scripts/generate-page-data.ts` saves them in each plugin's page data.

- **Similar** plugins share uncommon words in their names, tags and our own profiles: the description, what people do with the plugin and what they would search for (`src/lib/similar.ts`). A plugin without a profile is matched on its maker's description. An alternative that a maker names gets a nudge, and so do more downloads. Plugins that only work together are left out, and an alternative never counts as going together, even when a description names the other plugin. Compared by eye on 22 plugins, this beat the makers' words alone, and adding the map of jobs made it no better. This says what a plugin is about, never how good it is, and the rule is the same for every plugin, Relay included.
- **To use better matches,** replace the call to `findSimilar` in `prepareNextPlugins`. It returns ids by plugin, closest first, and nothing on the page depends on how they were chosen. If the matching no longer uses words, change the sentence under the cards in `SimilarPlugins.svelte` too.
- **The comparison** (`ComparePlugins.svelte`, with the arithmetic in `src/lib/compare.ts`) is a view beside the plugin's own downloads and versions, because people miss it further down on a phone. It opens with the four most downloaded plugins of the category. A plugin with less than a twentieth of their downloads opens with similar plugins instead, and one with at least 5% of its category opens with the shares.
- **Growth** starts at the first week that every plugin on the chart has, after the first two weeks of a young one, because a launch would make any later week look weak. Plugins with fewer than 20 downloads in that week are left out by name.
- **Rank** is counted among all listed plugins in every week, so that plugins of different categories can share the chart.
- **Time ranges** open on six months, which the page already holds. `/plugins/[id]/compared.json` and `/categories/[id]/totals.json` bring the others when someone picks one. A month shows days, each with the average of the seven days up to it. When a plugin's longer range doesn't load, the chart says so and ranks nobody.
- **The plugin's own charts come first.** Its page opens on its downloads, one tap from its versions and the comparison, and its maintenance stands above the similar plugins. Phones show four similar cards until someone asks for the rest.
- **Goes with** needs evidence: plugins found together in public vaults, or a description that names the other plugin. Without either, the section is left out.
- **Rising** needs a week that can be compared with the one before, at least 100 downloads and more than a month of counts, because small plugins double by chance.

### Plugins found together

`src/lib/data/plugin-pairs.json` holds GitHub's estimates of how many public vaults list two plugins. `collect_plugin_pairs.py` makes it, keeps totals only, and continues where it stopped. A pair is shown when at least 30 vaults have both, and when the other plugin is at least 1.3 times as common there as in all public vaults. Without that second rule every page would list the same popular plugins. People who publish a vault are not typical, many of these vaults are old, and new plugins are undercounted.

## Plugins changing places

`LeadersReplay.svelte` plays back which plugins were ahead, on `/leaders` and on every category page.

- **Show one plugin passing another, not only the result.** The row that moves up is lifted and slides over the one it passes, and an arrow stays beside its name for a moment. The weeks go by more slowly meanwhile.
- **Never change the order of the rows in the page while they move.** A browser drops the movement of an element that is taken out and put in elsewhere, so the row jumps. Only `transform` moves the rows, and the order in the page follows once they are at rest, for the keyboard and screen readers.
- With reduced motion nothing slides, and the arrow says who moved up.

## In use

The homepage's second chart sets the most downloaded plugins beside the same ones by how many public vaults have them turned on. `src/lib/in-use.ts` prepares it, `InUse.svelte` draws it and `pageUse` draws it for embeds.

- **Downloads and use are different questions.** Every update counts as a download, so a plugin with many versions stands higher on the left. The line between the two places shows it without a word of explanation.
- **Vaults updated in the last 3 months come first.** In all public vaults, newer plugins look rare because half the vaults haven't changed for about 10 months.
- **`src/lib/data/vault-use.json` holds totals only.** `collect_vault_use.py` finds the vaults with a plugin list, asks when each was last changed and counts each plugin. It takes about an hour and a half, because GitHub allows 10 code searches a minute, and it keeps no repository, owner or list of plugins. Downloads on the left follow the nightly numbers, and the vaults stay as they were on the day in the help beside the chart, so run it again every few months.
- **Add a plugin that enters the 15 most downloaded** to that file, or the chart leaves it out. Git is left out on purpose, because it is how many of these vaults got to GitHub.
- **Vaults on GitHub aren't typical,** so say "public vaults", never "users". Plugins that sync without GitHub look rarer than they are.

## Categories over time

`src/lib/category-growth.ts` prepares the chart on `/categories`, and `CategoryGrowth.svelte` draws it.

- **Each plugin counts once here, in its main category,** and the page says so. Everywhere else it counts in every category that lists it, but shares of a whole only add up when nothing is counted twice.
- **Plugins that have left Obsidian's list are included** for the time they were in it. They had about an eighth of all downloads in 2022, so earlier years would look smaller without them. Some left before they were sorted, or before the category they belong in existed. `departed.json`, beside `placements.json`, sorts those by hand.
- **Today's categories are used for all years.** A plugin that changed what it does stands in its present category from the start.
- **The gain and the fall in the sentence above** compare the first four weeks of the period with the last four.
- **Longer periods use longer steps,** and ranks the longest, because categories trade places by chance in single weeks.
- Weeks with fewer than four counted days are unknown, and the chart joins the weeks on both sides.

## Arranging the sky

The sky on `/plugins` shows the same dots in five arrangements, and they glide from one to the next so that people can follow a plugin. `src/lib/downloads/sky-arrange.ts` holds the places and the labels, and `PluginSky.svelte` draws them.

| Arrangement | What it shows that the others don't |
| --- | --- |
| Arrival | The boom since May 2026 |
| Category | How large each category is, and which plugins lead it. The distance from the middle of a cluster is the rank by downloads. Each plugin stands only in its main category, and the page says so |
| Latest version | Popular plugins that have been quiet for years |
| GitHub stars | Plugins with many downloads for their stars, and the reverse |
| Number of versions | Plugins with hundreds of versions and few downloads |

- **Tried and left out:** arrival against the latest version, where most dots lie on one line, and the hour and weekday of releases, which mostly shows the time zones of makers. Open issues, forks and contributors mostly repeat downloads or are nearly always 0 or 1.
- **Stars are not known for every plugin yet.** The nightly update asks GitHub about more each night. Until then the help beside the sky says how many it knows, and the picture leaves the others out of that arrangement.
- **A plugin that moved to another repository** has the stars and versions of the new one only.
- **Moving works as on a map.** Plus and minus, a pinch, a double click or a click on a date zoom in, down to a single day. Once closer, dragging moves the picture. In the whole picture, where there is nowhere to move to, the same drag draws a box to zoom to, and with Shift it does so everywhere. A plain scroll always moves the page, and so does a finger going up or down.
- **The dates belong to the picture.** They slide and spread with the dots, and each one zooms to its year, month or day. Zooming out goes back the same way.
- **The scale of downloads stays the same in Arrival** however close the view is, so a plugin keeps its height while the picture moves sideways.
- **It has a light and a dark version.** On light, dots get stronger where they would glow brighter on dark, so the text says "larger", never "brighter".
- **While dots move,** the small ones are set as single pixels, because 12,000 circles for each frame are too much for a phone.
- **Relay has its name in every view of the sky that names plugins.** By its downloads it would rarely get one. The name carries no mark, and `/how-we-make-this` says that it is always there. It takes no other plugin's turn, though a name right beside it can give way. The other plugins get names by the same rule for all.
- `page-data/sky-more.json` (66 KB compressed) is fetched with the names, never with the page.

## The plugin boom

`collect_plugin_boom.py` saves one total for each finished month in `src/lib/data/plugin-boom.json`, and `src/lib/plugin-boom.ts` prepares them for `/boom`. It keeps no project, commit or person.

- **Never compare plugins added to Obsidian's list across May 2026 to show growth.** A long queue was cleared around May 12, so November 2026 has over 100 times as many as November 2025, while new projects on GitHub grew about 8 times.
- A month that more than doubles from one with at least 100 projects is left out. WordPress did in May and November 2026, and in the last days of November a few accounts had uploaded many projects at once. If a real jump is ever hidden this way, check who made the projects before changing the rule.
- AI credits are a text search. They say nothing about any single plugin, so never label a plugin as made with AI. Show the tools as one line, because they differ in whether they leave a credit and the counts would read as a ranking. Compare three months with the same three a year earlier, since single months jump around. `CLAUDE.md` and `AGENTS.md` files are no better, because Obsidian's own template for new plugins includes one.
- npm answers for a finished month at any time, but GitHub's search slows down after about 30 requests, so collecting everything again can take an hour.

## Two-by-twos

A two-by-two puts the plugins of a category on a grid, rated from 1 to 10 on the two questions that set them apart in the discussions and comparisons people write. `src/lib/data/two-by-two/` has one file for each category or subcategory that has one, and `src/lib/two-by-two.ts` describes the format. Adding a file is all it takes.

- **Only where plugins compete.** If the most downloaded plugins of a category do different jobs, such as a font loader and a home page in Appearance, a grid says nothing about which to choose. Leave it out, or group the plugins by what they do.
- **Go by subcategory** when only part of a category competes, as with search. Name the file after the subcategory and set `subcategory` and `among`. The chart then stands on the page of the subcategory, and one without a subcategory on the page of its category. Mind maps have none, because plugins that keep the map in the note only show it, and those with files of their own edit it, so both questions gave the same answer. Graphs and charts have none for the same reason: the prettiest graphs explain the least, and charts drawn from many notes are the ones set up from menus.
- **Take the questions from people.** Read what they weigh up on the forum, on Hacker News and in comparisons, and link it under `why`.
- **Write ten steps that anyone can check** for each scale, before scoring. Each score needs the maker's own words. READMEs of some large plugins are short, so look at the documentation, settings and release notes too, or a plugin looks simpler than it is.
- **Drop a pair that says the same thing twice.** When the correlation of the two scales is above about 0.5 in either direction, or more than four plugins share a spot, try another question and use the dropped one for the color.
- **Leave out plugins that are only filed there,** and say so in the account. Todoist Sync is not in the chart of task managers, for example.
- **Translate a quote that isn't in English** in `xWhyEnglish` or `yWhyEnglish`. The page says that the translation is ours.
- **Say where each plugin stands** in one sentence, `stands`, which opens the chart on the page of that plugin. Read the names of the four corners against every dot in them, since a name that fits most dots can be untrue for one.
- **One rule for every plugin,** Relay included. On every plugin page whose chart holds Relay, the help beside it says that System 3 makes both Relay and the site. No step may be worded so that a high score means better.
- **Give months, not "this week",** in the account, because the text doesn't change with the data. Work out every claim about downloads from `static/observatory/plugin-history/` for that month, never from a single week. Update `checked` when the scores have been read again.

## Known problems in the numbers

`src/lib/downloads/series.ts` handles these and `notes.ts` writes the notes that visitors see. The recorded files are never changed. Ranks, and totals outside the charts, are always the ones Obsidian reports. Only a chart's running total and its "All time" number include versions that Obsidian no longer counts.

| When | What happened | What the charts do |
| --- | --- | --- |
| Before May 12, 2026 | Few plugins got through Obsidian's review queue. Arrivals jumped from almost none a week to hundreds when [automatic reviews began and Obsidian cleared over 2,300 waiting submissions](https://obsidian.md/blog/future-of-plugins/) | Don't compare new plugins with a time before then. The homepage uses the average of the four weeks before, and `/new` explains the jump |
| March 13 to 25, 2026 | Counts fell to about a quarter for every plugin, for an unknown reason | Show them as reported, and say so in the help beside the chart |
| June 15, 2026 | Versions left the counts of 503 plugins at once, taking 1.06 million downloads out of their totals. Checked against our 2025 archive, they were of two kinds: pre-releases (2,108 left and 3 stayed), and versions whose release had already been deleted from GitHub (129 left and 1 stayed). Of the normal releases that GitHub still listed in October 2025, 99.4% stayed. So Obsidian probably counted again from what GitHub listed that day, without pre-releases. We found no announcement | Keep the last count of each version in the running total, and say so |
| Any time | A version leaves a plugin's counts, or comes back into them | The same rule for every plugin: its downloads happened, so they stay in, and they aren't new when it comes back |
| Any time | Obsidian lowers a total without dropping versions | Leave the day empty and say so |
| June 16 to September 6, 2026, and some days since | A plugin's total stands still for a day, and the next one often catches up. Sometimes the count is normal again first and catches up two to seven days late, for many plugins on the same day (December 21, 2026) | If it caught up, share it over the days it covers. If one of the seven days after stands out by about what was missed, give the missed day that part (`findCatchUp`), or the week is estimated upwards and counts it twice. If it never caught up, treat the day as unknown. A week with one to three unknown days is drawn as if they had been like its other days, in a lighter color. Sums keep only what was counted |
| Single days, such as Linter on September 23, 2026 | A total jumps by far more than usual, probably a correction | Keep it in the sums, leave it out of every change, cut the bar off, and say so |
| July to early November 2026 | Automated requests fetched the ten newest versions of most plugins, rose until October and mostly stopped in early November | Keep them in the numbers, and say so above the treemaps when either of the compared periods touches those days (`AUTOMATED_REQUESTS` in `series.ts`) |
| Any time | A plugin is missing from the counts for a day or more | Up to seven days, share the growth evenly in the sums and mark it as an estimate. A line or bars of single days use `knownDays`, which leaves out a share over more than three days, because a plugin that was gone for so long had far fewer downloads and the even share looks like a fall to nearly zero (Outliner, December 2026). `Sparkline.svelte` draws a dotted line there. Longer than seven days, leave the chart empty, add the growth to any period that holds the whole gap, and say so. A plugin last counted within the past seven days stays in the comparisons |
| When we first saw a plugin | Many plugins arrived with downloads from before our first count | Say "in total, counted since", never "downloads since" |
