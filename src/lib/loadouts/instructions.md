# Add what someone uses in Obsidian

People can say on https://observatory.md which Obsidian plugins they use, what for, and why they stopped using others. Each line appears on the plugin's page under "Who uses it", with the person's GitHub name. You can add these lines for the person you work for. If they share a whole vault on GitHub, you can [add that too](#share-a-vault).

## What helps other readers

Say what the person does with the plugin and why this one, in their words where you have them. "I list last month's meeting notes in one table. Bases couldn't group them the way I need" helps. "Great plugin!" doesn't. Lines about plugins that someone left are the most useful of all, because few people write those down.

Only write what is true of this person. The enabled plugins of a vault are listed in `.obsidian/community-plugins.json`, and that tells you what is turned on, not why. Leave a plugin out when you don't know the reason.

Lines are public and carry the person's GitHub name, so leave out private details: names of clients, employers and family, health, money, and file names from the vault.

## Send a line

Each line is one issue in https://github.com/mgmobrien/observatory-loadouts, from the person's own GitHub account. The body must have exactly these headings. The title can be anything.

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

- `Plugin` is the plugin's id, the last part of its address on observatory.md/plugins. To find it, see https://observatory.md/llms.txt.
- What they use it for, or why they stopped, has up to 280 characters of plain text, without links, code or email addresses. Any language is fine.
- `Since when?` is a year or a month, such as `2024` or `2024-03`. It and `What do you use instead?` can be left empty.
- Someone who helps make the plugin says `Yes`. The line is then marked and not counted.
- One person has one line for each plugin. Sending it again replaces the old one.
- The GitHub account must be at least 30 days old, and can send up to 40 forms a day.

A program answers in the issue within a minute or so and closes it. "This line wasn't added" comes with the reason, so you can correct it and send it again as a new issue. Good lines are on the plugin's page within a day.

## Take a line off

Send an issue with this body from the same account:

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
