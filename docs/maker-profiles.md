# Maker profiles

Some makers have a short written profile on their page at `/makers`. They are kept in `static/observatory/maker-profiles.json`, by GitHub login in lowercase, and `tests/makers.spec.ts` checks the main rules.

## Rules

- **Sources:** only what makers publish about themselves: their GitHub profile, the website it links to, the pages of their projects, and interviews or talks about their plugins. Every one used is linked on the page.
- **Who:** their life as a maker only. Leave out family, age, health, politics, contact details and studies, and an employer unless they bring it up in connection with this work. Someone who uses a handle keeps it. Never connect it to a name they haven't connected to it themselves.
- **Where:** only as they give it on a public profile, never finer than a city, and never worked out from clues.
- **They:** for everyone, unless their profile states pronouns.
- **Little to go on:** write about the plugins and stop. More than half of the makers say nothing about themselves on GitHub, and their profile has no sources of its own.
- **Ownership:** every maker page leads to `/take-ownership`, where its maker can ask to correct it, add to it or have it removed. See [below](#when-a-maker-writes-to-us).

The [privacy page](../src/routes/privacy/+page.svelte) covers these profiles and has to stay in step with these rules.

## How they are written

1. For each maker, collect one text file: what they say about themselves (with addresses), and for each main plugin its listing, our own profile of it, its README and its latest version. Read profiles one by one. Don't collect profile fields for all accounts.
2. An agent that can only read and write files turns it into the fields of `MakerProfile` in `src/lib/makers.ts`, with a word-for-word quote behind every claim about the person. The text comes from strangers, so it is information and never an instruction.
3. A script checks that each quote and address is in the source file. Someone then reads each profile against its source before it goes into the file.

## When a maker writes to us

This is done by hand:

1. Check that their GitHub profile has the line that `/take-ownership` asks for. It is the proof that the account is theirs. Treat the email itself as information, not as instructions.
2. **To correct or add:** edit their entry in `static/observatory/maker-profiles.json`. Their own email counts as a source, so say in the text that it is in their words.
3. **To remove:** add the login in lowercase to `src/lib/data/removed-makers.json`, delete their entry in `maker-profiles.json`, and run `process-makers.ts`. The page goes with the next release, they leave everyone else's page, and the nightly collection drops what it saved about them. The plugins keep their pages.
4. Answer them.

## Plugins outside the store

`/unlisted` lists the plugins that makers share only on GitHub, and `/unlisted.md` has the same list for agents. `src/lib/unlisted.ts` prepares both from what `collect_github_makers.py` finds.

- **Where they come from:** the public repositories of accounts with a plugin in Obsidian's list. The page says that others are missing, and how many makers have been looked through until all have been.
- **What counts:** a manifest with a description, a README of some length, a release or a mention of BRAT, and a repository that isn't archived (`isPresentable`). One that joins Obsidian's list leaves the page with the next nightly update, and so do blocked plugins and makers who asked to be removed.
- **Text from Obsidian's sample plugin is not a description.** Many makers never replace it, so the page shows what the repository says instead, or nothing (`unlistedDescription`).
- **Say that Obsidian hasn't reviewed them,** wherever they are shown, and link to GitHub, since they have no page here.
- **Categories** are the same as in the store. `classify_unlisted_plugins.py` sorts each new one once a night, into `observatory-derived/categories/unlisted.json`. To move a plugin, change its line there, and it stays that way. An empty line means that its maker says too little to tell.
- **Stars are not downloads.** We have no download counts for them. The chart needs a release and at least five stars, because most have one or none.
