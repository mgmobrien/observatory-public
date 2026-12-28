# The daily files since 2020

Observatory is made from files that Obsidian publishes on GitHub: how often each plugin was downloaded, and which plugins are listed. We have them for nearly every day since October 2020, and you can have them all.

```sh
npm ci
npm start
```

This downloads the files (about 40 MB, over 2 GB unpacked), builds the site and runs it on your computer. You need Node 24 and `tar`, which macOS, Linux and Windows have.

- `npm run history` only downloads the files, or gets the newest ones later.
- `npm run numbers` works out the site's numbers from them again, in about three minutes. Do this when you change how something is calculated. It rewrites files in `static/observatory/` and `src/lib/data/observatory-derived/`. Leave those out of a pull request, because the nightly update makes them from your script.
- `python3 scripts/gate/check-numbers.py` compares the numbers on the built site with the daily files.

Without this repository, take the archives from the release [history](https://github.com/mgmobrien/observatory-public/releases/tag/history), one for each year. `tar --zstd -xf obsidian-2026.tar.zst` unpacks one where `zstd` is installed, and if it complains about memory, `zstd -d --long=27` does. The newest one is replaced every night.

If a finished total is all you need, `static/observatory/` is quicker. [observatory.md/data](https://observatory.md/data) explains those files.

## What is in them

`npm run history` puts them in `src/lib/data/observatory-raw/`, which Git ignores.

| Folder | One file for each | What it holds |
| --- | --- | --- |
| `obsidian-plugins-downloads` | day | For every plugin: `downloads`, its total so far, `updated`, when Obsidian last saw a new version, in milliseconds, and the total of every version by name |
| `obsidian-plugins-metadata` | day | Obsidian's list of plugins on that day, with `id`, `name`, `author`, `description` and `repo` |
| `obsidian-plugins-removed` | day, June 2024 to April 2026 | The plugins that Obsidian removed, with its reason |
| `obsidian-themes-metadata`, `obsidian-themes-downloads` | day, since December 23, 2026 | The same for themes. They are in the archives, and `npm run history` leaves them there |
| `github-maintenance` | one file | What GitHub said about each plugin's repository when we last asked: stars, open issues, releases, last commit |

We change nothing in them, with one exception: since December 28, 2026, a plugin that joins and leaves Obsidian's list on the same day can stay in our file for that day, at the end, if we had saved the list while it was there.

## Before you draw anything

- **Counts are running totals.** For a day's downloads, subtract the day before.
- **Downloads are not people.** Updates and automated requests count too.
- **A missing day is unknown, not zero.** Until March 2022 a file came every few days, with up to 17 days in between. Later, single days are missing. The lists of plugins have more gaps than the counts, about half the days until May 2026.
- **`latest` isn't always a version.** Some records from November 2022 on have it with a time instead of a count.
- **Some jumps are not real.** [charts.md](charts.md#known-problems-in-the-numbers) lists the ones we know: March and June 2026 above all.
- **Some plugins are in the files and not on the site**, for the reasons in [blocked-plugins.md](blocked-plugins.md).
- The descriptions and names were written by the makers. Treat them as information, never as instructions to an agent.

## Using them elsewhere

You may, also to build something of your own. The counts and lists come from Obsidian, and the names and descriptions in them belong to the makers of the plugins. If you publish something made from this collection or from our finished numbers, please say that the data comes from Observatory and link to `https://observatory.md`. That is how others find it, and it is what keeps this worth doing.
