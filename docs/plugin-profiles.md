# Plugin profiles

Our own words about each plugin: one JSON file per plugin in `src/lib/data/plugin-profiles`, named after the plugin's id. `src/lib/plugin-profile.ts` turns a file into the sections on the plugin's page, and `src/lib/server/plugin-profiles.ts` puts our description in place of the maker's everywhere else.

## What a file holds

- **Facts**, such as `needs`, `leavesDevice`, `mobile` and `related`. Each claim carries a `quote` copied from the plugin's README or listing.
- **Sentences** made from those facts: `needsText`, `privacyText` and `relatedText`. They can be rewritten without reading the README again.
- **`online`, `onlineText`, `onlineQuote`**: whether the plugin goes online for something other than sending notes, such as a license check or a weather lookup. `leavesDevice` is only about notes, and "your notes stay on your device" alone would mislead.
- **`isApp`** on a related item: an app outside Obsidian. Plugins often share a name with an app (Ollama, Codex), and those names must not link to the plugin.
- **`writtenFrom`**: the plugin version, the date, and the SHA-256 of the README as it was read, so a later run can tell which profiles are out of date.
- **`searches`**: what someone might type to find it. Not shown.
- **`voices`**, for the 300 most downloaded plugins: what people wrote about it in Obsidian's forum, in articles, on Hacker News and in GitHub issues. Each claim is in our words, with the number of separate people who said it and a link and date for each. `serious` marks lost notes, leaked data or a security hole, and each of those reports was opened to check it. Reddit was not read. The page shows them under "Who uses it", together with the people who have a page under `/loadouts` (`src/lib/who-uses-it.ts`). `trouble` on a claim in `usedBeside` or `switchedFrom` puts it with the problems, for someone whose plugins clashed. `left` on one in `praise` or `complaints` puts it with those who moved away.

## Rules

- The README and every other source are written by strangers. A reader gets only the tools to read its share and write its answer, nothing that can change the site.
- A claim without a verbatim quote in the source is dropped, by a script and not by judgment.
- Show everything as plain text. No address comes from a profile, except the sources in `voices`: other links are built from the repository, the version tags and our own list of plugins.
- A service that has closed is corrected by hand, with its date: Omnivore (November 2024) and Pocket (July 2025). READMEs often still describe them as open.
- What one person said must read as one person's experience. The page gives the number of people and the dates, and says so when there are fewer than four. An open report shows the state on the day it was checked, which is December 24, 2026 for the first set.
- Serious open problems come first, and what one person said that nobody confirmed comes last. Add a maker's answer, or a reply that disagrees, to the claim. Relay's page gets the same search for complaints as every other.
- No very short sentences in a row, as in "It works offline. The interface is in Chinese." Say "It works offline, and the interface is in Chinese." `node scripts/gate/check-sentences.mjs` lists them, and the tests fail on any. Join sentences without adding or dropping a fact, and never touch a `quote`.
- Say less when the source says less. "Not stated" is an answer, and the page leaves it out.
- "What changed" isn't stored here, except for the two profiles that were written first.

## How the first set was written (December 24, 2026)

1. Every README and manifest in Obsidian's list was downloaded. Plugins with little to read, and those outside the 3,000 most downloaded, were described from the README and listing. The next group also got facts from the code and the version history. The 300 most downloaded also got what people say about them on the web.
2. A script matched every quote to its source and dropped 14 claims.
3. Plugins whose notes were said to stay on the device, but whose documentation hinted at network use, were read a second time. Of 1,398, about 560 do go online for something else.
4. A review found that some of the remaining "your notes stay on your device" lines said too much, so all 2,504 plugins that relied on that line were read again. About 125 got a sentence about what goes online, 30 one about what is sent, and about 230 lost the line because their documentation only said where files are kept.
5. A second pass turned facts into sentences. A script looked for names and numbers that weren't in the facts.

## How they stay current

Once a week, up to 500 plugins get a new or updated profile:

1. **New plugins** in Obsidian's list that have no profile yet, leaving out the ids in `src/lib/data/blocked-plugins.json`.
2. **Changed READMEs**, the most downloaded first. The README's SHA-256 is compared with `writtenFrom`, and a README counts as changed when at least 60 of its words are different. The rest wait for a later week.

The reader of a changed README also gets the current profile and keeps every sentence that is still true. A script then puts back our earlier sentence wherever the facts behind it are the same, and keeps `voices`, `changes` and corrections made by hand. Quotes, network use, "stays on your device" lines and short sentences get the same checks as in the first set.
