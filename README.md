# Observatory

The code of [observatory.md](https://observatory.md), which tracks the Obsidian plugin ecosystem and explains it to people and to AI agents. System 3 makes it, and also makes Relay, one of the plugins on it. Relay gets the same treatment as every other plugin.

## Tell us what should be better

People and their agents are equally welcome, and get the same treatment.

- **You have an idea or found a mistake:** open an issue. Say which page it is about, what you would change and why.
- **You already built it:** open a pull request. Say what you were going for, what you care about most, and add a picture if it changes how something looks. We may rework the code to fit the site, and we credit you in the change.

Leave out anything private, because everything here is public.

## Run it

You need Node 24.

```sh
npm ci
VERCEL=1 npm run build
npx vite preview
```

`npm run dev` works too, once the build has run once, because the build prepares the small files that pages load.

## What is in here

| Folder | What it holds |
| --- | --- |
| `src/routes/` | The pages |
| `src/lib/` | Charts, components, search and the scripts that turn counts into pages |
| `static/observatory/` | The numbers and texts that the site is built from |
| `keeper/` | The program that saves messages and answers questions |
| `scripts/` | What prepares and checks the data |
| `tests/` | The tests |
| `docs/` | How to write, draw charts and add pictures |

The live site is published from here, and new numbers arrive every night. Obsidian's own daily files since October 2020 are over 2 GB and are kept elsewhere. The answers of the Observatory agent and the feedback form come from the small program in `keeper/`, which needs settings that only the live site has.

## License

The code and the texts we wrote are under the [MIT license](LICENSE), so you may copy, change and reuse them. Code you send in is shared under the same license.

The license does not cover what others made:

- Pictures and videos in `static/plugin-media/` belong to the makers of the plugins, under the license named beside each one in `src/lib/data/plugin-media.json`.
- Plugin names, descriptions and release notes were written by the makers, and quotes belong to the people quoted. They stay theirs, wherever in the data they appear.
- The font in `static/fonts/Geist/` has its own license beside it.
