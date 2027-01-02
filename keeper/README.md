# The keeper

A small program of its own that holds the site's keys: the store with visitors' messages, searches and saved pages, the AI provider, the GitHub token and the secret of the schedules. The site itself holds none. So a bad change to a page, such as one that came from a stranger's idea, can't read what visitors sent us or spend our money.

| Address | What it does |
| --- | --- |
| `POST /api/requests` | Saves a message |
| `POST /api/searches` | Saves a finished search |
| `POST /api/answers` | Lets the Observatory agent answer a question |
| `/api/pages` and below | Saves, shows, changes, deletes and reports the pages visitors make ([rules](../docs/custom-pages.md)) |
| `GET /api/frozen` | Keeps our own data files of a day for frozen charts ([rules](../docs/sharing.md#charts-on-other-peoples-sites)). Only the site's server asks |
| `GET /api/inbox` | Gives the saved searches and messages to our own computer, which has the only key (`lib/inbox.ts`). The site doesn't pass this address on |
| `GET /api/searches/check` | The weekly check of saved searches, for the schedule only |
| `POST /api/searches/notes` | Tells the site whether notes it was sent are those of the last weekly check. Only the site's server asks |
| `GET /api/searches/status` | Says whether that check works, without words or counts |
| `GET /api/release-counts/collect` | Counts release downloads, for the schedule only |
| `GET /api/release-counts/status` | Says whether that count works |

The site's `vercel.json` passes the public ones on, so visitors use the same addresses as before.

## Rules

- **Never import code from outside this folder.** Types are fine, because they disappear when it is built. Anything else would let a change to the site run beside the keys.
- What the site says (`lib/site.ts`) is data. It can shape an answer's words, but links only go to our own pages.
- Ideas from GitHub may never change this folder. The filter in `scripts/ideas/check-change.mjs` stops them.

What this doesn't prevent: a bad page could still pass on what someone types into it, until it is undone. The site's security rules in `vercel.json` limit where a page can send things.

## On your computer

```sh
REQUESTS_DIR=/tmp/requests SITE_URL=http://localhost:5180 npm run dev:keeper
npx vite preview --port 5180
```

Questions about numbers need the page data, which `npm run build` makes.

The tests also need the settings in `.github/actions/built-site/action.yml`.

## How it is published

It is a Vercel project of its own, `observatory-keeper`, with `keeper` as its root directory. A merge to `main` that changes this folder publishes it within about a minute, before the site itself, whose release takes several. So change an address here first in a way that the old site can still use.

`package-lock.json` names the exact packages, because they run beside the keys. Vercel installs those and no others, and runs none of their install scripts. To change one, edit `package.json`, run `npm install --package-lock-only --ignore-scripts` in this folder and read what changed. Keep the versions the same as the site's, since the tests use those.

- **Settings:** `BLOB_STORE_ID` and `GITHUB_COUNTS_STORE_ID` name the two stores, which it signs in to with Vercel's short-lived identity. `RELEASES_GITHUB_TOKEN` is a token that can only read public repositories, and `CRON_SECRET` is random text that keeps others from starting the schedules. Vercel shows nobody these two again. If one is lost, make a new one. `SAVE_PAGES=off` closes saved pages.
- The AI Gateway stops it at $10 a month.
- Its address is open to everyone, because the site passes visitors on to it. Other versions of it need the team's login.
- `lib/http.ts` tells visitors apart by `x-forwarded-for`, and `api/answers.ts` tells people from AI agents by the `Origin` header. Check both when the way to this program changes.
