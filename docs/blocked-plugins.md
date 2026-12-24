# Plugins we leave out

`src/lib/data/blocked-plugins.json` lists the plugins that Observatory leaves out of every list, chart, total, guide, comparison and recommendation. It is for plugins that copy another one without crediting it. Being a competitor of Relay is never a reason.

A blocked plugin keeps its page, so that someone who looks it up by name finds out why we leave it out. The page holds a notice and a few facts: no write-up, chart, comparison or install button. The files for agents carry the same notice.

## Before a plugin gets the notice

The notice is one calm sentence in normal type: "We don't list this plugin, because it's an uncredited clone of [the original]." A line or two of evidence follows. It is still a serious thing to say about someone's work, so all of this has to be true:

1. **The version people install today contains code from the original.** Compare the newest release, not only the repository. Similar features, names or screens are not evidence.
2. **Nothing else explains the match.** Leave out lines that both took from a shared library or template, and check that the original published them first.
3. **The credit is missing.** Look in the README, the license, the notices, the source files and the released files.
4. **A reader can check it.** Link to both files at a fixed version. Leave out anything we can only see privately.
5. **Someone else has checked it.** A person or agent who didn't gather the evidence opens each link and compares it with our words.
6. **The owner of the site has approved the exact words for this plugin.** A pull request alone never adds a notice.

Say only what the evidence shows. Don't guess at motives, and don't call anyone a scammer or a thief. If Obsidian removed an earlier listing, say which one. If we make the original, set `weMakeIt`, which adds that to the notice.

Check again when a new version comes out, and update `version` and `checked`. If the credit has been added or the code is gone, take the notice down.

## The list

- `plugins` holds the plugin ids. `notice` is the notice on the plugin's page, and `src/lib/blocked-plugins.ts` describes its fields. Until there is one, the page says only that we leave the plugin out. An earlier listing of the same plugin has `page` instead, and its address leads to that plugin's page.
- `repos` holds the start of repository names, in lower case. A new listing from a repository that starts this way is left out from its first day, and the data check warns until its id is added to `plugins`.

The collected data still has these plugins. The scripts in `processing/` leave them out, and `scripts/gate/check-data.mjs` stops a nightly update that brings one back into the published data. Text that people write isn't checked, so don't name a blocked plugin in a guide, a write-up or a chart's data.
