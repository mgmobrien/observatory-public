Make one note per book with [[obsidian-book-search-plugin]], and add [[bookshelf]] if you also want to log pages and see statistics. To bring years of reading over from Goodreads, look at [[dogear]] first.

## Make a note for each book

Run `Create new book note`, type a title, an author or an ISBN, and choose the book. Book Search [fills in a note](https://github.com/anpigon/obsidian-book-search-plugin#how-to-use) with its details and can save the cover in your vault. It looks in Open Library, which needs no account, unless you choose Google Books or the Korean service Kakao, which [need a key of your own](https://github.com/anpigon/obsidian-book-search-plugin#service-provider).

Two people who wrote about it say that it makes adding books easy ([one](https://news.ycombinator.com/item?id=44612801), [the other](https://www.dsebastien.net/how-i-manage-books-and-summaries-in-obsidian/)), and a third calls it [a critical part](https://curtismchale.ca/2025/12/29/my-2026-obsidian-setup) of how they track their library. Older advice to search with Google no longer works without a key.

**How sure we are:** confident, because its documentation and the people who use it agree.

## Keep a list without another plugin

Give each book's note a `type` property with the value `book`, a `status` of `To read`, `Reading` or `Finished`, and a `rating`. Bases, which comes with Obsidian, then shows the notes as a table or as cards, and our [guide to Bases](/guides/bases) has a book list to copy that uses these names. This is enough if you only want to know what you have read and what is next.

## Log pages and see statistics

Bookshelf shows every note in a folder called `Books` as a library. It reads your progress from [lines in the book's note](https://weph.github.io/obsidian-bookshelf/reading-progress), which you can type yourself or add with a form:

```
## Reading Journey

- 2027-01-02: Started
- 2027-01-02: 1-40
- 2027-01-05: 85
- 2027-01-20: Finished
```

It works out from those lines whether a book is unread, being read or finished, and has a page of statistics for each year. Audiobooks can be logged by time.

**How sure we are:** leaning this way. Its documentation is thorough, but we found nobody writing about using it.

## Move over from Goodreads

Dogear [reads the file that Goodreads exports](https://github.com/MasoudMiM/obsidian-dogear#bring-your-goodreads-library-with-you), with your shelves, ratings and reviews, and shows what it will create before it writes anything. It can also export your library again. It is young and has few downloads, so try it in a copy of your vault.

**How sure we are:** leaning this way, from its documentation alone.

## Other ways

- [[library]] keeps films, series, games and music beside your books.
- [[global-book-search]] searches Goodreads and national libraries when Book Search doesn't find an edition.
- There are [more plugins for books, films and collections](/categories/import-external-services/books-films-collections).

We haven't tried these plugins ourselves.

## Sources

### The plugins

- [Book Search](https://github.com/anpigon/obsidian-book-search-plugin)
- [Bookshelf: reading progress](https://weph.github.io/obsidian-bookshelf/reading-progress)
- [Dogear](https://github.com/MasoudMiM/obsidian-dogear)

### People who use them

- [A comment on Hacker News, July 2025](https://news.ycombinator.com/item?id=44612801)
- [Sébastien Dubois on managing books, July 2024](https://www.dsebastien.net/how-i-manage-books-and-summaries-in-obsidian/)
- [Curtis McHale’s setup for 2026](https://curtismchale.ca/2025/12/29/my-2026-obsidian-setup)
