Keep writing ordinary footnotes and let [[side-notes]] show them in the margin. Your notes still work without the plugin, because underneath they are normal footnotes.

<figure class="margin-note" aria-label="A drawing of a sidenote">
<p>The bridge was built in 1882.<sup>1</sup> Most people cross it without looking down, which is a pity, because the old ferry steps are still there.</p>
<aside><sup>1</sup> The date is carved on the north side.</aside>
</figure>

## Set it up

1. Install Side-Notes and open its settings.
2. Change the sidenote format from HTML to [footnotes](https://github.com/cparsell/sidenotes#sidenotes), which the maker still marks as experimental. HTML writes code into your text that only looks right with the plugin or your own styles.
3. Write a footnote as you always would:

```
The bridge was built in 1882.[^1]

[^1]: The date is carved on the north side.
```

The note then stands beside its line, both in the normal editing view and in Reading view. While editing, you can click it in the margin to change it and press Enter to save.

## Good to know

- A sidenote needs room. In a narrow window the margin shrinks and then [disappears](https://github.com/cparsell/sidenotes#responsive-layout).
- Footnotes have to fit on one line here, so a long aside is better off in the text.
- For a remark without a number, name the footnote `[^mn-1]` instead of `[^1]`.
- Its maker lists two [known problems](https://github.com/cparsell/sidenotes#known-issues): numbering can't restart at each heading, and after you change a style setting, sidenotes can be missing while you edit until you restart Obsidian.

## Two others to look at

- [[sidenotes]] only moves the footnotes you mark, as in `[^~1]`, and leaves the others at the bottom. That suits a text with both sources and asides. It is [for computers only](https://github.com/pkustura/obsidian-sidenotes#installation) so far, and very new.
- [[micropatches]] is a set of small changes to Obsidian, and [footnotes in the margin](https://github.com/flowing-abyss/obsidian-micropatches#patches) is one of them. Everything in it is off until you turn it on.

If you only want to see all footnotes of a note together, turn on [Footnotes view](https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Footnotes%20view.md), which comes with Obsidian and lists them in the sidebar.

**How sure we are:** leaning this way, because the footnote format is still experimental. We went by what the makers write, haven't tried the plugins ourselves, and found hardly anyone comparing them.

## Sources

### Obsidian

- [Obsidian Help: Footnotes view](https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Footnotes%20view.md)

### The plugins

- [Side-Notes](https://github.com/cparsell/sidenotes)
- [Live Sidenotes](https://github.com/pkustura/obsidian-sidenotes)
- [Micropatches](https://github.com/flowing-abyss/obsidian-micropatches)
