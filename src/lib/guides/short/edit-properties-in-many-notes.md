Obsidian can rename a property everywhere by itself. To set, change or remove a value in many notes you need a plugin: [[metaedit]] for a whole folder, [[multi-properties]] for the results of a search, and [[bases-toolbox]] if you want to be able to undo it.

| To do this | Use | Undo it later |
| --- | --- | --- |
| Rename a property everywhere | Obsidian’s own All properties view | Rename it back, unless the new name was already in use |
| Set a value in a folder | [[metaedit]] | No |
| Change notes that a search finds, or remove a property | [[multi-properties]] | Not that we found |
| Change the rows of a base, or replace a value everywhere | [[bases-toolbox]] | Yes, from its history |

Make a copy of your vault first. An ordinary undo only reaches the note you are in, and [our guide to backups](/guides/back-up-and-undo) shows how.

## Rename a property in every note

1. Turn on **Properties view** under Settings, Core plugins.
2. Open **All properties** in the sidebar. It lists every property in your vault.
3. [Right-click the property](https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Properties%20view.md) and rename it.

This changes the name, such as `Author` to `author`, and leaves the values alone.

## Set a value for a whole folder

With MetaEdit, [right-click the folder](https://github.com/chhoumann/MetaEdit/blob/HEAD/website/src/content/docs/guides/bulk-edit.md) and choose `Bulk edit metadata in this folder (and subfolders)`. Type the property, press Enter, and type the value. If some notes already have that property, you choose between skipping them, adding your value to theirs, and overwriting. Skipping is the safe choice.

It can't remove a property or set an empty value, and its own guide warns that a bulk edit can't be undone.

## Change the notes that a search finds, or remove a property

Multi Properties works on a folder, on files you selected, on open tabs, or on [the results of a search](https://github.com/technohiker/obsidian-multi-properties#features). Search for what the notes have in common, right-click the search pane, and add or remove properties there. To change a value, add the property again and choose to overwrite. The plugin [remembers that choice](https://github.com/technohiker/obsidian-multi-properties/tree/HEAD/src), so set it back to ignoring existing values afterwards. Going by its code, unticked checkboxes and zeros are replaced even then.

In April 2026 one person reported that it [garbled emojis and special characters](https://github.com/technohiker/obsidian-multi-properties/issues/53) in their notes. The maker couldn't make it happen again and closed the report, so the cause may lie elsewhere, but try it on a few notes first.

## Change the rows of a base, with undo

Open a base that shows the notes you want, and run `Bulk edit base results` from Bases Toolbox. It can set a value, set it only where it is missing, add to a list, or delete the property. Every change is [kept in a history](https://github.com/grub-basket/Bases-Toolbox#bulk-edit-base-results), where you can take it back. It can also replace one value with another across the vault, such as `todo` with `to-do`.

**How sure we are:** confident about what each one does, because their documentation says so plainly. We lean toward these three but haven't tried them ourselves, and we found few people writing about bulk edits.

## Other ways

- [[obsidian-file-cooker]] edits properties as well as moving, renaming and merging notes, and keeps copies for undoing.
- [[obsidian-linter]] tidies how properties are written, which is another job than changing their values.
- There are [more plugins for properties](/categories/vault-organization/properties).

## Sources

### Obsidian

- [Obsidian Help: Properties view](https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Properties%20view.md)

### The plugins

- [MetaEdit: bulk edit](https://github.com/chhoumann/MetaEdit/blob/HEAD/website/src/content/docs/guides/bulk-edit.md)
- [Multi Properties](https://github.com/technohiker/obsidian-multi-properties)
- [Multi Properties: its code](https://github.com/technohiker/obsidian-multi-properties/tree/HEAD/src)
- [Multi Properties: garbled characters, April 2026](https://github.com/technohiker/obsidian-multi-properties/issues/53)
- [Bases Toolbox](https://github.com/grub-basket/Bases-Toolbox)
