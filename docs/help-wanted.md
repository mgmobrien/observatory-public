# Charts we'd love help with

Questions that the data can answer and that nobody has drawn yet. Take one, or bring a better one of your own. [history.md](history.md) says how to get all the data with one command.

**What you get:** your name beside the chart, with a link, on our page. The name also stands in every copy that people embed on their own sites.

## Open questions

| Question | Where to look | Watch out for |
| --- | --- | --- |
| **How long does a plugin live?** Of the plugins listed in 2021, 2022 and so on, how many still got a new version one, two and three years later? | `updated` in the download files, and the lists | `updated` moves only when a version comes out. Before May 2026 few plugins got through review, so the years differ in kind |
| **How long does it take to reach 10,000 downloads,** and has it become harder? | Download files, by the month a plugin was first counted | Many plugins arrived with downloads from before our first count |
| **Do the biggest plugins get a larger share every year?** What part of all downloads goes to the top 10, 100 and 1,000? | Download files | Compare downloads within a period, not lifetime totals |
| **How fast do people move to a new version?** Which plugins have most of their downloads on the newest version within a week, and which don't? | Versions in the download files | A version's count includes everyone who updated |
| **What do makers promise?** How the words in plugin descriptions changed since 2020 | The lists | Descriptions change, so read the one from that day |
| **Which plugins came back?** Quiet for a year or more, then a new version: what happened to their downloads? | `updated`, then release notes in `github-release-notes` | A small repair can end a long silence too |
| **What happens when a plugin changes hands?** | `repo` in the lists, from one day to the next | A renamed GitHub account looks the same as a new owner |
| **What did people use instead** when a popular plugin left the list? | `obsidian-plugins-removed`, and downloads in the same category | Timing alone proves nothing, so say what else could explain it |
| **Which weeks of the year are busy?** New Year, summer, the start of term | Download files since 2022 | The jumps in [charts.md](charts.md#known-problems-in-the-numbers) |

Corrections are as welcome as charts. If a number on the site disagrees with the daily files, show us the day and the plugin.

## How to send one

1. **Only the idea or the finding:** open an issue with the question, what you found and a picture if you have one. We can build it, and you still get the credit.
2. **The finished chart:** open a pull request. [charts.md](charts.md) has the rules, of which these matter most: it makes sense at a glance, it says the finding in words, and it answers when someone points at it.
   - Put the calculation in a script beside the others in `scripts/build-data/` or `src/lib/utils/observatory-data-processing/processing/`, so that the chart stays up to date.
   - Add yourself to `src/lib/chart-credits.ts`, with the name and link you want to be known by.
3. **Something in between** is fine. A script that gets the numbers right is most of the work.

We may rework a chart to fit the site, and your name stays on it. If we don't take one, we say why.
