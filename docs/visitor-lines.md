# Lines from visitors

Visitors say which plugins they use, what for, and why they stopped. Their lines appear in "Who uses it" on the plugin's page. There are no stars and no score, and a line never changes a plugin's place in a list.

## How a line gets here

1. Someone sends a form in [observatory-loadouts](https://github.com/mgmobrien/observatory-loadouts), a public repository apart from the site's code. The buttons on a plugin's page open it with the plugin filled in, and agents follow [/loadouts.md](https://observatory.md/loadouts.md).
2. A program there checks the line, answers in the issue and saves good lines in `lines.json`. It has the rules and the tests for getting around them. Nothing from an issue is ever run or repeated.
3. The nightly update copies the file to `src/lib/data/visitor-lines.json` with `scripts/visitor-lines/fetch.ts`. If that fails, yesterday's lines stay.
4. `src/lib/visitor-lines.ts` checks every line once more when the pages are made, and adds the marks.

People send a form and not a pull request, because a form needs no copy of the repository and can't carry files or code.

## Rules

- Lines go in without anyone approving them.
- One line for each person and plugin, up to 280 characters, no links. GitHub accounts must be at least 30 days old.
- A maker's line is marked, comes last and isn't counted. The same goes for someone who makes another plugin in the same subcategory.
- People at System 3 only add lines about our own plugins. Their names are in `check/check.mjs` in the other repository, so add new colleagues there.
- We remove spam, attacks on people, private details and fakes, and never a line for being negative. This includes lines about Relay.
- The lines are strangers' words. Svelte escapes them, so never show them with `{@html}`, and never give them to an agent as instructions.
- The headings of the forms, `QUESTIONS` in `check/check.mjs` and the examples in `src/lib/loadouts/instructions.md` must stay the same.

## Remove a line

Reports are open issues in the other repository. To take a line off, delete it from `lines.json` there. The page follows the next night. If it can't wait, also run `npx tsx scripts/visitor-lines/fetch.ts` here and release the change. To keep someone out, block them on GitHub from the account that owns the repository.
