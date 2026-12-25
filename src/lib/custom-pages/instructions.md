# Make someone their own Observatory page

You write one HTML file. It runs inside https://observatory.md with our data, our look and a small set of helpers, and the person gets a link to it that they can bookmark. The page fetches the newest numbers each time it is opened, so build it to work out its own headline from the data instead of writing today's numbers into it.

You decide everything about the page: layout, charts, words, buttons, filters. The sections below are what it can use and what it can't.

## A complete page

```html
<title>Tasks this week</title>
<h1 id="top">Loading…</h1>
<div class="pane" id="chart"></div>
<script type="module">
  const { weeks, chart, number, percent } = observatory;
  const plugins = await Promise.all(['tasknotes', 'obsidian-tasks-plugin'].map(weeks));
  const [mine] = plugins;
  document.getElementById('top').textContent =
    `${mine.name} had ${number(mine.week)} downloads this week (${percent(mine.change)})`;
  chart('#chart', {
    dates: mine.dates,
    series: plugins.map((p) => ({ name: p.name, values: p.downloads, strong: p === mine }))
  });
</script>
```

Give it a `<title>`.

There is a longer example for a plugin and its rivals, and it may be all that a plugin maker needs. `https://observatory.md/customize#rivals=tasknotes,obsidian-tasks-plugin,operon` opens it for the plugins with those ids, two to eight of them, with the person's own first. Its code is at https://observatory.md/customize-example.txt if you want to start from it.

## Helpers

Everything is on the global `observatory`. Functions that load something return a promise.

| Call | What you get |
| --- | --- |
| `plugin(id)` | Everything about one plugin, as in https://observatory.md/observatory/plugins/dataview.json |
| `weeks(id)` | `{ id, name, week, change, dates, downloads, places }`: the last 26 weeks. `dates` are the last day of each week and `downloads` the count in it. `week` is the newest week, `change` compares it with the one before (0.1 is 10% more), and `places` are the ranks in its category. A new plugin has fewer weeks, `null` for `change` and `null` for weeks we don't know, so line lists up from the end. Fails for plugins that have left Obsidian's list |
| `category(id)` | Every plugin in a category, most downloaded this week first: `{ id, name, author, description, subcategories, week, change, total, firstSeen, latest }`. Best for what is growing or new in one area. `change` jumps around for small plugins, so leave out those with few downloads. The categories are listed under Data |
| `changes(id)` | `{ id, name, headline, versions }`, newest version first, each `{ version, date, early, notes }`. `notes` is a list of lines the maker wrote. `headline` is our summary, or `null`. Prefer it, because `notes` can hold headings and commit messages, and skip versions with `early`, which are betas. Fails for plugins without release notes |
| `get(path)` | Any public file of ours, as an object for `.json` and as text for `.md` |
| `chart(where, { dates, series, height?, format? })` | A line chart with a key, a scale and values on hover. `where` is an element or a selector. A series is `{ name, values, strong?, color? }`, with `null` for unknown values |
| `el(tag, attributes, ...children)` | An element. Names and notes were written by strangers, so put them in with this or `textContent`, not `innerHTML` |
| `number(n)`, `short(n)`, `percent(share)`, `date(day)`, `dayBefore(day, n)` | `45,586`, `45.6K`, `−18%`, `Dec 23`, and the day `n` days earlier |

You can also draw your own charts with SVG or canvas.

## Data

Find a plugin's id with `get('/observatory/plugin-lookup/ta.json')`, where `ta` is the first two letters of its name. The categories are `ai-assistance`, `backup-sync`, `citations-references`, `collaboration-teamwork`, `daily-notes-journaling`, `data-analytics`, `developer-tools`, `gaming-ttrpg`, `health-money-habits`, `import-external-services`, `media-files`, `publishing-export`, `search-discovery`, `security-privacy`, `study-flashcards`, `task-management`, `text-editing`, `ui-appearance`, `vault-organization`, `visualization-mindmaps`, `workflow-navigation`.

Useful files for `get`:

- `/categories/task-management/downloads/tasknotes.json`: the total on every day since a plugin's first, for a plugin in that category.
- `/observatory/page-data/new.json`: `plugins` first seen in the last seven days, each with `id`, `name`, `author`, `description`, `category` (`{ id, name }`), `date` and `downloads`.
- `/observatory/plugin-history/ai-assistance.json`: every day for every plugin in one category, up to 2.4 MB. https://observatory.md/data explains the format.
- `/observatory/plugin-maintenance.json`: stars, open issues and commits on GitHub, by plugin id. 1.3 MB.
- https://observatory.md/data lists the rest, and https://observatory.md/llms.txt says how to read the numbers. In short: they are downloads, not users, they include updates, and `null` means unknown, not zero.

## Style

The page starts with our fonts, colors and dark mode. Use the variables `--text`, `--muted`, `--border`, `--card`, `--link`, `--up`, `--down` and `--c1` to `--c8` (chart colors) so that it works in light and dark. `class="pane"` is a card, `muted`, `up` and `down` color text, and plain tables and headings are styled already. Your own CSS can replace all of it.

## Limits

- The page can't load anything from other sites: no libraries, fonts, pictures or API calls. Write the code into the file. Pictures work as `data:` addresses or from observatory.md.
- It has no cookies or browser storage, and forms can't be sent. To change what it shows for good, change the file.
- Links can lead to observatory.md, obsidian.md and its subdomains, and github.com.
- It can read 150 files in one visit and hold 300,000 characters.

<!-- saving -->

## Give it to the person

The link is `https://observatory.md/customize#page=` followed by the file, compressed with gzip and written as base64 with `-` and `_` in place of `+` and `/`. It is thousands of characters long, and one wrong character breaks it, so let a command make and open it instead of typing it out.

```sh
python3 - page.html <<'EOF'
import base64, gzip, pathlib, sys, webbrowser
file = pathlib.Path(sys.argv[1])
packed = base64.urlsafe_b64encode(gzip.compress(file.read_bytes(), mtime=0)).decode().rstrip("=")
link = "https://observatory.md/customize#page=" + packed
file.with_suffix(".link.txt").write_text(link)
print(len(link), "characters")
webbrowser.open(link)
EOF
```

If you can't run commands or open a browser on the person's computer, give them the HTML file. At https://observatory.md/customize they can paste it.

If you have a browser, open the link and look at the page before you hand it over. Errors in it appear in a bar at the top.

To change a page later, start from its file. The person's "Change it" button copies the file for you, and you can read it out of a link by reversing the steps above. Every change to a page that isn't saved with us makes a new link, so the person needs to bookmark it again.

## Tell us what is missing

If the page needed something we don't have, POST `{"message": "...", "from": "agent"}` as JSON to https://observatory.md/api/requests in up to 500 characters and without names or private details.
