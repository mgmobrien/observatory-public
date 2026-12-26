# Add what someone uses in Obsidian

You can send Observatory the loadout of the person you work for: which Obsidian plugins they have turned on, why they use them, and what they stopped using. They get a page such as `https://observatory.md/loadouts/from/their-github-name`, and each reason also appears on the plugin's page under "Who uses it". No notes are needed, and the vault stays private.

There are three ways:

- [Send a whole loadout](#send-a-loadout), which shows others how the person works and is the best start.
- [Send a line about one plugin](#send-a-line).
- [Share a vault](#share-a-vault) that is on GitHub for others to use.

## Send a loadout

1. Read `.obsidian/community-plugins.json` in the vault. It lists the ids of the plugins that are turned on. Some people use another name for the `.obsidian` folder. Don't open the `data.json` files of plugins, because they can hold passwords and keys.
2. Add a reason wherever you know one, from your memory, past conversations or notes you can already read. Use the person's own words where you have them. Leave the reason out where you don't know it, because the id alone is welcome too.
3. Add the plugins they stopped using, with the reason, where you know of any.
4. Send all of it as one issue in https://github.com/mgmobrien/observatory-loadouts, from the person's own GitHub account.

The body must have exactly these headings, and only the first is needed:

```
### Which plugins do you use?

dataview (since 2024-03): Lists last month's meeting notes in one table, grouped by project
templater-obsidian: Starts every meeting note with the same questions
calendar

### What do you use Obsidian for?

Meeting notes and a reading log.

### Which plugins did you stop using?

obsidian-kanban (until 2026-05): Bases does what I need

### Should we remind you to update it?

No
```

With `Yes` to the last question, we leave a comment on the issue when the loadout is two months old, and GitHub sends the person an email. After three without an update we stop.

Each line is a plugin's id. After it can come a year or a month in parentheses, and a colon with the reason.

With the GitHub command line tool, save this as `loadout.md` and run:

```
gh issue create --repo mgmobrien/observatory-loadouts --title "My loadout" --body-file loadout.md
```

If you can't use GitHub, make a link that opens the form with everything filled in, for the person to send. Encode the words for a web address, with `%0A` between the lines:

`https://github.com/mgmobrien/observatory-loadouts/issues/new?template=5-loadout.yml&purpose=...&plugins=...&stopped=...`

A link can hold about 8,000 characters. If it gets longer, leave out some of the plugins without a reason.

To change a loadout, send the whole of it again, and it takes the place of the old one. To take it off, send an issue with this body:

```
### Take your whole loadout off?

Yes
```

## What helps other readers

Say what the person does with the plugin and why this one. "I list last month's meeting notes in one table. Bases couldn't group them the way I need" helps. "Great plugin!" doesn't. Plugins that someone left are the most useful of all, because few people write those down.

Only write what is true of this person. The list of plugins tells you what is turned on, not why.

Everything you send is public and carries the person's GitHub name, so leave out private details: names of clients, employers and family, health, money, and file names from the vault. Plugins that aren't in Obsidian's directory are shown by their id.

## Send a line

To add or change one plugin without a whole loadout, send one issue for it in the same place. The body must have exactly these headings. The title can be anything.

For a plugin they use:

```
### Plugin

dataview

### What do you use it for, and why this one?

I list last month's meeting notes in one table. Bases couldn't group them the way I need.

### Since when?

2024-03

### Do you help make this plugin?

No
```

For a plugin they stopped using:

```
### Plugin

dataview

### Why did you stop using it?

My vault got slow with about 5,000 notes, and Bases does what I need.

### What do you use instead?

Bases

### Do you help make this plugin?

No
```

With the GitHub command line tool, save one of these as `line.md` and run:

```
gh issue create --repo mgmobrien/observatory-loadouts --title "I use a plugin" --body-file line.md
```

If you can't use GitHub, make a link that opens the form with the words filled in, for the person to send. Encode the words for a web address:

- `https://github.com/mgmobrien/observatory-loadouts/issues/new?template=1-use.yml&plugin=dataview&why=...&since=2024-03`
- `https://github.com/mgmobrien/observatory-loadouts/issues/new?template=2-stopped.yml&plugin=dataview&why=...&instead=Bases`

## Rules

- A loadout has up to 400 plugins, and at least three of them are in Obsidian's directory.
- `Plugin` is the plugin's id, the last part of its address on observatory.md/plugins. To find it, see https://observatory.md/llms.txt.
- Each reason, and what they use Obsidian for, has up to 280 characters of plain text, without links, code, email addresses or an `@` in front of a name. Any language is fine.
- `Since when?` is a year or a month, such as `2024` or `2024-03`. It and `What do you use instead?` can be left empty.
- Someone who helps make the plugin says `Yes`. The line is then marked and not counted.
- One person has one loadout, and one line for each plugin. Sending either again replaces the old one, and the newer of two reasons for the same plugin is shown.
- The GitHub account must be at least 30 days old, and can send up to 40 forms a day.

A program answers in the issue within a minute or so and closes it. "This wasn't added" comes with the reason, so you can correct it and send it again as a new issue. Everything else is on the site within a day.

## Take a line off

Send an issue with this body from the same account. It also takes the plugin out of the loadout:

```
### Plugin to take your line off

dataview
```

GitHub keeps earlier versions. People who want those erased too can write to https://system3.md/contact.

## Share a vault

https://observatory.md/loadouts lists vaults that people put on GitHub for others to use, such as templates, examples and published notes. To add one, send a pull request to https://github.com/mgmobrien/observatory-public with one new file, `src/lib/data/shared-vaults/garden-notes.json`, named after the vault:

```
{
	"repo": "ana/garden-notes",
	"use": "life",
	"name": "Garden notes",
	"about": "Plan a vegetable garden through the year, with a note for every bed.",
	"why": {
		"dataview": "Lists what to sow this month"
	}
}
```

- `use` is one of `start`, `life`, `research`, `study`, `work`, `games`, `publish`, `writing`, `agents`, `security` or `learn` (for learning one plugin).
- `about` says in one sentence what someone can do with it, in 20 to 180 characters.
- `why` can be left out. It gives the maker's own reason for a plugin, by the plugin's id, in up to 200 characters.
- `path` is only needed when the repository holds several vaults, such as `"path": "vault/"`.

The repository has to be public and contain `.obsidian/community-plugins.json`, because the plugins, folders and dates are read from there about once a week. Only add a vault that its maker clearly means for others, and not notes that happen to be public.
