# Monthly awards and badges

Each month, the most downloaded plugin in every category and subcategory gets an award. Its maker can put a badge in their README, and the badge links to a page about that award which stays for good.

## The rule

- The plugin with the most reported downloads in the calendar month wins. Days on which Obsidian corrected a total are left out, as they are on the charts.
- A category or subcategory needs at least 20 plugins with a count, and the winner at least 500 downloads.
- A plugin counts in full in every category and subcategory that lists it.
- The rule is the same for every plugin. Relay's award pages say that we make it.

A badge says what its plugin was the most downloaded Obsidian plugin for, in the largest letters. That is what we counted. "Best" would be a judgment that nobody made.

It also has to be clear at a glance who won. The laurel is one sentence that starts with the winner, whose name is bold and never cut off, on two lines if it's long. Our logo and name stand apart from it, small, between the tips of the wreath. When they stood under the plugin's name, larger than it, Observatory looked like the winner. The small badge starts with the winner's name too.

Every badge carries the logo from `src/lib/dome.ts`, never a redrawn one.

The words for each category and subcategory are in `src/lib/award-jobs.ts`. Our own names, such as "Editing together live", mean little to someone who sees only the badge. The words must cover the same plugins as the category: "sync" would claim too much for "hosted sync". Every new category needs some, or the nightly script stops. They are saved with each award, so changing them only affects later months.

## How a month is saved

The nightly update runs `process-awards.ts`. Once there are counts for five days after a month's end, which shows whether a jump on its last days was a correction, it writes `src/lib/data/observatory-derived/awards/<month>.json` with the winner, the nine behind it, and what the badge needs. The page and the badge read only this file, so a plugin that later moves, changes its name or leaves Obsidian's list changes nothing.

**A saved month is never written again.** `check-data.mjs` stops the nightly update if one changed. If fewer than 80% of the older plugins were counted in a month, the script leaves that month out and tries again the next night. If a plugin had no count in the three days before a month, its downloads count from its first count in that month, so a gap can only lower its number.

If a winner is put on the block list, its award page leads to the month's page and its badge stops working.

November 2026 is the first month. Automated requests raised the counts of most plugins until November 7, and the pages of that month say so.

## Addresses that can never change

People paste these into pages that we can't edit.

| Address | What it is |
| --- | --- |
| `/awards/<month>/<category or subcategory>` | The page of one award, such as `/awards/2026-11/bases-lists` |
| `/awards/<month>` | All awards of a month. `/awards` shows the newest |
| `/badge/<plugin>/<month>-<category or subcategory>.svg` | The badge, only for the winner |

`?theme=light` gives the light badge, and `?look=` the style. We offer two:

- `laurel`: a plain wreath with all the words inside it, black for light pages and white for dark ones.
- `slim`: one small badge, 30 pixels high and just as plain, for the row of badges at the top of a README.

`&color=` with six hex digits draws either in that one color, such as `?look=laurel&color=c2410c`. Anything else there is ignored, so the badge still shows.

Both have a transparent background. The browser draws the PNG that people can save, so it has no address that we'd have to keep.

`stars`, the one without a choice, is the first design. We stopped offering it, but it still works. The code that makers copy centers the laurel, and leaves the small badge in its row. Add new designs as new names for `look`, and keep the old names working. Don't give a category and a subcategory the same id: the script stops if two share one. If an id is ever renamed, old awards keep the old one.

## The page of an award

Most people who open it saw the badge somewhere and want to know whether it is true. So it opens as a celebration, with the wreath large in the middle, and the ranking and the rule follow as the proof. The heading gives the number of downloads, because the wreath already says what the plugin won. For the maker there is one small button under the wreath, "Share badge". It opens the style, the color, the code and the picture right there, and the wreath is the preview. The page has no other share button.

This is the only place that offers the badge. Other pages may say what a plugin won and link to the award, but they don't ask anyone to put up a badge.

## The pictures

`src/lib/badges/` draws them. A picture in a README can't load our fonts, so `src/lib/cards/outline.ts` turns its words into shapes. The site's mark is `MARK` in `badge.ts`. Badges set nothing in the browser, and we don't count who sees them.
