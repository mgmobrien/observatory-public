# Short guides

A short guide answers one question that people really have, on a page of its own at `/guides/{slug}`. The list stands under "Short answers" on `/guides`. When one grows into a comparison, it can become a full guide at the same address.

## Which questions get one

Start from what people search for, here and on Google, and turn it into questions.

1. **Put searches that want the same thing together.** One question gets one page, however many ways there are to ask it.
2. **Look for a page that answers it already.** A plugin's or a theme's name has its own page. If a guide, a subcategory or a plugin page should answer the question and doesn't do it well, improve that page instead.
3. **Write the question in general words,** the way most people would type it into a search engine. Never publish what a visitor typed, and never say that somebody asked, how often or when. That also goes for commit messages and pull requests. Leave out a question that could point to one person.
4. **Take at most three at a time,** those that help the most people. Writing none is fine.

## Writing one

- Add an entry to `src/lib/guides/guides.ts` with `short: true`, and the text as `src/lib/guides/short/{slug}.md`.
- The first paragraph is the answer, whole. Someone who reads nothing else should know what to do.
- Name a plugin as `[[plugin-id]]`, which becomes a link with its current name.
- List every outside link under `## Sources`, in groups that start with `###`. A test compares them.
- Aim for 300 to 500 words. Say how sure we are, whether we tried it, and what could go wrong with someone's notes.
- Our search agent's answer to the same question is a start, never a source. Go to the plugins' own documentation and to what people wrote about using them.
- The [style guide](style-guide.md) and [Checking a guide](operations.md#checking-a-guide) apply in full, so an agent that didn't write it compares every claim with its source.

## Answers that change

Some questions have an answer that moves with the counts, such as which categories grow fastest. Such a page has three parts, as on the [subcategory pages](subcategory-pages.md):

| Part | Where it comes from | How often it changes |
| --- | --- | --- |
| The answer and the table | Worked out by `src/lib/guides/live.ts` | Nightly |
| The paragraph below the answer | Written by an agent, in `src/lib/guides/live-notes.json` | When it no longer holds. Its numbers are filled in nightly |
| What the numbers mean | Written by an agent, in `short/{slug}.md`, without any numbers that move | Seldom |

The paragraph is saved with what it rests on, such as which category leads. When that changes, or after 35 days, the page leaves the paragraph out until there is a new one, so old words never stand beside new numbers. So say only what it rests on: who leads, who gained next, who lost most, and whether those who lost were still downloaded more.

To keep it current:

1. Run `npm run generate:pages`, then `npx tsx scripts/live-guides.ts facts`. Nothing is needed while `due` is false.
2. Write the paragraph to a file, with `[[ai-assistance]]` for a name and `{{ai-assistance.from}}`, `.to` or `.times` for a number.
3. Run `npx tsx scripts/live-guides.ts save note.txt`. It refuses numbers of your own.

## The weekly round

1. Start a branch from the newest `main`. Stop if last week's pull request with short guides is still open.
2. Gather questions, choose and write, as above, and bring live paragraphs up to date.
3. Have another agent check every claim, and fix what it finds.
4. Run `npx playwright test guides`, and open one pull request. Whoever wrote the guides doesn't merge them. They go out with the next normal release, never in one of their own.
