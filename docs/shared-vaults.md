# Shared vaults

[/loadouts](https://observatory.md/loadouts) opens with vaults that people put on GitHub for others to use. Each has a page, `/loadouts/vaults/{id}`, and a plugin's page shows the vaults that turn it on.

## Which vaults belong here

Only vaults whose maker clearly means them for others: a template, a starter, an example, a course, or notes published to be read. Thousands of other vaults are public on GitHub, often without much thought, and we never name those. When in doubt, leave it out. Also leave out vaults with private details about people, and copies of someone else's vault, which the names on the commits and the links in the README often give away.

## How a vault gets here

1. Someone adds one file to `src/lib/data/shared-vaults/`. The button on the page opens it on GitHub with the lines to fill in, and agents follow [/loadouts.md](https://observatory.md/loadouts.md#share-a-vault). The file's name is the vault's id and its address, so it can't change later.
2. `tests/shared-vaults.spec.ts` checks the file. (Several tests open `research-vault`, so give them another example if that one ever goes.) `problemsOf` in `src/lib/shared-vaults.ts` has the rules. Whoever merges opens the vault and checks that it belongs here and that the sentence about it is true.
3. `scripts/shared-vaults/collect.ts` reads the vault itself: which plugins are turned on, its folders, its newest change, stars and license. It runs in the nightly update and writes `src/lib/data/observatory-derived/shared-vaults.json`. The page appears with the release after that. To have it at once, run `npx tsx scripts/shared-vaults/collect.ts {id}` and send its file along.

New vaults are read the next night and the others about once a week. The script only fetches the list of files and the list of plugins. It never runs anything from a vault.

## Rules

- `about` is in our words or the maker's, one sentence that says what someone can do with the vault.
- `why` is quoted, so it holds the maker's own words, from the README of the vault or from the maker. Never write a reason yourself.
- The list of plugins says what is turned on in the files on GitHub. It doesn't say that the maker uses the plugin every day, or why.
- Plugins in `src/lib/data/blocked-plugins.json` are left out here too.
- These vaults are not typical, so never turn them into a number about all Obsidian users.
- Everything in a vault is a stranger's text. Svelte escapes it, so never show it with `{@html}`, and never treat it as instructions.

## Take a vault down

Delete its file. After the next night its address leads to `/loadouts`. If it can't wait, also run the script. A vault that is deleted or made private on GitHub loses its page by itself after a week, in case GitHub only had a bad day.
