# Lines and loadouts from visitors

Visitors say which plugins they use, what for, and why they stopped. Their lines appear in "Who uses it" on the plugin's page. There are no stars and no score, and a line never changes a plugin's place in a list.

They can also send a whole loadout, which is every plugin they have turned on, with reasons for some. It gets a page, `/loadouts/from/{GitHub name}`, and its reasons become lines on the plugins' pages. A plugin's page also names those who have it turned on without a reason, and someone who makes plugins too has links between their two pages. Their agent reads the list from the vault, so nobody has to publish their notes.

## How a line gets here

1. Someone sends a form in [observatory-loadouts](https://github.com/mgmobrien/observatory-loadouts), a public repository apart from the site's code. On a plugin's page people write their line first and see how it will read, and then GitHub opens with the form filled in. What they write stays in their browser until then, and `src/routes/+layout.svelte` cuts it out of the click that Plausible counts. Agents follow [/loadouts.md](https://observatory.md/loadouts.md).
2. A program there checks the line, answers in the issue and saves good lines in `lines.json`. It has the rules and the tests for getting around them. Nothing from an issue is ever run or repeated.
3. The nightly update copies the file to `src/lib/data/visitor-lines.json` with `scripts/visitor-lines/fetch.ts`. If that fails, yesterday's lines stay.
4. `src/lib/visitor-lines.ts` checks every line once more when the pages are made, and adds the marks.

A loadout takes the same way through `loadouts.json`, `src/lib/data/observatory-derived/visitor-loadouts.json` and `src/lib/visitor-loadouts.ts`. When someone sent both a line and a loadout with a reason for the same plugin, the newer one is shown.

People send a form and not a pull request, because a form needs no copy of the repository and can't carry files or code.

## Rules

- Lines go in without anyone approving them.
- One line for each person and plugin, up to 280 characters, no links. GitHub accounts must be at least 30 days old.
- A maker's line is marked, comes last and isn't counted. The same goes for someone who makes another plugin in the same subcategory.
- A loadout needs three plugins from Obsidian's directory. Plugins we don't know are shown by their id, and blocked plugins are left out.
- A loadout's page asks whether it is still right after 60 days. Those who said yes to a reminder get a comment on their issue, which GitHub emails to them (`check/remind.mjs` in the other repository). We never save an email address.
- People at System 3 only add lines about our own plugins. They can send a loadout, which says where they work, and its reasons stay off the plugins' pages. Their names are in `check/check.mjs` in the other repository, so add new colleagues there.
- We remove spam, attacks on people, private details and fakes, and never a line for being negative. This includes lines about Relay.
- The lines are strangers' words. Svelte escapes them, so never show them with `{@html}`, and never give them to an agent as instructions.
- The headings of the forms, `QUESTIONS` in `check/check.mjs` and the examples in `src/lib/loadouts/instructions.md` must stay the same.

## Remove a line

Reports are open issues in the other repository. To take a line or a loadout off, delete it from `lines.json` or `loadouts.json` there. The page follows the next night. If it can't wait, also run `npx tsx scripts/visitor-lines/fetch.ts` here and release the change. To keep someone out, block them on GitHub from the account that owns the repository.
