/**
 * "Who uses it" on a plugin's page: people who use it or speak well of it, people who moved away,
 * and people who reported a problem. There are no stars, because an average of two or three ratings
 * says little, while what someone used it for and why they stopped can be compared with your own case.
 *
 * It joins the claims in our write-ups with the people who have a page under /loadouts.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { usesOfPlugin } from "./loadouts/people";
import type { PluginProfile, Voice } from "./plugin-profile";
import { LINES_REPO, type VisitorLine } from "./visitor-lines";
import { loadoutPath } from "./visitor-loadouts";

export type Lane = "use" | "left" | "problem";

export interface Said {
  /** Whose name comes before the text: someone with a page under /loadouts, or a visitor */
  person?: { name: string; href: string };
  /** A visitor's own words, with what they add to them */
  visitor?: { more: string; maker?: boolean; rival?: string };
  text: string;
  /** How many people it speaks for */
  people: number;
  sources: Array<{ text: string; href: string; date: string | null }>;
}

/** What strangers wrote, sorted into lanes when the page data is made */
export interface Voices {
  /** Separate people over all the lanes */
  people: number;
  newest: string | null;
  /** People in each lane. Someone who moved away counts there and nowhere else. */
  counts: Record<Lane, number>;
  lanes: Record<Lane, Said[]>;
}

export interface Dot {
  lane: Lane;
  who: string;
  when: string;
  date: string;
  href: string;
  lines: Array<{ text: string; people: number }>;
}

export interface WhoUsesIt {
  headline: string;
  /** Where the lines come from and what they can't show */
  note: string;
  lanes: Record<Lane, Said[]>;
  chart: DotChart | null;
}

export interface DotChart {
  /** Each column's dots for each lane, oldest first */
  lanes: Record<Lane, Dot[][]>;
  columns: number;
  years: Array<{ year: number; columns: number }>;
  /** What one column covers */
  step: "quarter" | "half-year" | "year";
}

export const LANES: Lane[] = ["use", "left", "problem"];

/** Fewer than this many dots say nothing that the list doesn't */
const FEWEST_DOTS = 5;
/** As many columns as leave room for a finger on a phone */
const MOST_COLUMNS = 14;

const month = (date: string, style: "short" | "long") =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  });

const kinds = {
  forum: "Forum",
  issue: "GitHub",
  blog: "Article",
  hn: "Hacker News",
};
const authors: Record<string, string> = {
  Forum: "Someone in the forum",
  GitHub: "Someone on GitHub",
  Article: "The writer of an article",
  "Hacker News": "Someone on Hacker News",
};

/** The same page, however its address was written */
const samePage = (url: string) =>
  url.replace(/^https:\/\/(www\.)?/, "").replace(/\/?([?#]utm.*)?$/, "");

const siteOf = (page: string) => page.split("/")[0];

export function prepareVoices(
  voices: NonNullable<PluginProfile["voices"]>,
): Voices | null {
  const { people, newestSourceDate } = voices;
  if (!people) return null;
  const toSaid = ({ claim, people, sources }: Voice): Said => ({
    text: claim,
    people,
    sources: sources
      .filter(({ url }) => url.startsWith("https://"))
      .map(({ url, date, kind }) => ({
        text: date ? `${kinds[kind]}, ${month(date, "short")}` : kinds[kind],
        href: url,
        date,
      })),
  });
  // Serious open problems come first. What one person said and nobody confirmed comes last.
  const rank = ({ serious, status, people }: Voice) => {
    if (!serious || status === "fixed") return 1;
    if (status === "open") return 0;
    return people > 1 ? 1 : 2;
  };
  const staying = (claims: Voice[]) => claims.filter(({ left }) => !left);
  const moved = [...voices.switchedFrom, ...voices.usedBeside];
  const reported = new Set(
    voices.knownProblems.flatMap(({ sources }) =>
      sources.map(({ url }) => url),
    ),
  );
  const problems = [
    ...voices.knownProblems,
    // Unless the same report is listed already
    ...moved.filter(
      ({ trouble, sources }) =>
        trouble && !sources.every(({ url }) => reported.has(url)),
    ),
  ].sort((a, b) => rank(a) - rank(b));
  const complaints = staying(voices.complaints);
  const lanes: Record<Lane, Voice[]> = {
    use: [
      ...staying(voices.praise),
      ...moved.filter(({ trouble }) => !trouble),
    ],
    left: [
      ...voices.switchedTo,
      ...[...voices.praise, ...voices.complaints].filter(({ left }) => left),
    ],
    // A complaint stands among the first three, so that reports of faults don't push them all away
    problem: [
      ...problems.slice(0, 2),
      ...complaints.slice(0, 1),
      ...problems.slice(2),
      ...complaints.slice(1),
    ],
  };
  const seen = new Set<string>();
  const count = (claims: Voice[]) => {
    let total = 0;
    for (const { people, sources } of claims) {
      const fresh = sources.filter(({ url }) => !seen.has(url));
      for (const { url } of fresh) seen.add(url);
      // One person can have written two of the posts
      total += Math.min(fresh.length, people);
    }
    return total;
  };
  const left = Math.min(count(lanes.left), people);
  const use = Math.min(count(lanes.use), people - left);
  return {
    people,
    newest: newestSourceDate,
    counts: { use, left, problem: people - left - use },
    lanes: {
      use: lanes.use.map(toSaid),
      left: lanes.left.map(toSaid),
      problem: lanes.problem.map(toSaid),
    },
  };
}

const words = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];
const inWords = (count: number) => words[count] ?? String(count);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const persons = (count: number) =>
  `${inWords(count)} ${count === 1 ? "person" : "people"}`;

function headlineOf(
  name: string,
  { use, left, problem }: Record<Lane, number>,
  /** How many people the listed problems speak for, also when they are counted elsewhere */
  listed: number,
): string {
  const also = `${listed === 1 ? "One" : "Some"} of them also had a problem or a complaint.`;
  const using =
    use === 1
      ? `One person uses ${name} or speaks well of it`
      : `${capital(persons(use))} use ${name} or speak well of it`;
  const trouble = `${inWords(problem)} had a problem or a complaint`;
  if (use && left && problem)
    return `${using}, ${inWords(left)} moved away and ${trouble}.`;
  if (use && left)
    return `${using}, and ${inWords(left)} moved away from it.${listed ? ` ${also}` : ""}`;
  // Say so here, because a headline with only the good half would mislead
  if (use && problem) return `${using}, and ${trouble}.`;
  if (use && listed)
    return use === 1
      ? `${using}, and also had a problem or a complaint.`
      : `${using}, and ${also.charAt(0).toLowerCase()}${also.slice(1)}`;
  if (use) return `${using}, and we found nobody who moved away.`;
  if (left) {
    const leaving = `${capital(persons(left))} moved away from ${name}`;
    return problem
      ? `${leaving}, and ${trouble}.`
      : `${leaving}, and we found nobody who praised it.`;
  }
  if (problem)
    return problem === 1
      ? `The one person we found writing about ${name} had a problem or a complaint.`
      : `The ${persons(problem)} we found writing about ${name} all had a problem or a complaint.`;
  return `So far, we have only found its maker saying that they use ${name}.`;
}

function drawDots(lanes: Record<Lane, Said[]>, today: string): DotChart | null {
  const dots = new Map<string, Dot>();
  // Someone who moved away has one dot, there, even when they also praised it or had a problem
  for (const lane of ["left", "use", "problem"] as const) {
    for (const { person, visitor, text, people, sources } of lanes[lane]) {
      for (const { text: source, href, date } of sources) {
        if (!date) continue;
        const line = {
          text: visitor
            ? `“${text}”${visitor.maker ? " (helps make it)" : visitor.rival ? ` (makes ${visitor.rival})` : ""}`
            : person
              ? `${person.name} ${text}`
              : text,
          people,
        };
        const dot = dots.get(samePage(href));
        if (dot) dot.lines.push(line);
        else
          dots.set(samePage(href), {
            lane,
            who: person?.name ?? authors[source.split(",")[0]],
            when: month(date, "long"),
            date,
            href,
            lines: [line],
          });
      }
    }
  }
  const all = [...dots.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (all.length < FEWEST_DOTS || all.every(({ lane }) => lane === "problem"))
    return null;

  const from = Number(all[0].date.slice(0, 4));
  const newest = all[all.length - 1].date;
  const to = Number((newest > today ? newest : today).slice(0, 4));
  const count = to - from + 1;
  const perYear = [4, 2].find((parts) => parts * count <= MOST_COLUMNS) ?? 1;
  const column = (date: string) =>
    (Number(date.slice(0, 4)) - from) * perYear +
    Math.floor(((Number(date.slice(5, 7)) - 1) * perYear) / 12);
  const columns = count * perYear;
  const laneOf = (wanted: Lane) => {
    const cells: Dot[][] = Array.from({ length: columns }, () => []);
    for (const dot of all)
      if (dot.lane === wanted) cells[column(dot.date)].push(dot);
    return cells;
  };
  return {
    lanes: {
      use: laneOf("use"),
      left: laneOf("left"),
      problem: laneOf("problem"),
    },
    columns,
    years: Array.from({ length: count }, (_, i) => ({
      year: from + i,
      columns: perYear,
    })),
    step: perYear === 4 ? "quarter" : perYear === 2 ? "half-year" : "year",
  };
}

/** Null when we know of nobody */
export function whoUsesIt(
  plugin: { id: string; name: string },
  voices: Voices | null | undefined,
  /** The day of the newest data, which ends the chart */
  today: string,
  /** What visitors told us, newest first */
  said: VisitorLine[] = [],
): WhoUsesIt | null {
  const named = usesOfPlugin(plugin.id);
  if (!voices && !named.length && !said.length) return null;

  const lanes: Record<Lane, Said[]> = { use: [], left: [], problem: [] };
  const counts = { ...(voices?.counts ?? { use: 0, left: 0, problem: 0 }) };
  // Where a post is counted already: with those who left first, then use, then problems
  const known = new Map<string, Lane>();
  for (const lane of ["left", "use", "problem"] as const)
    for (const { sources } of voices?.lanes[lane] ?? [])
      for (const { href } of sources)
        if (!known.has(samePage(href))) known.set(samePage(href), lane);
  const counted = new Set<string>();
  for (const { id, name, lane, text, url, date, read, maker } of named) {
    lanes[lane].push({
      person: { name, href: `/loadouts/${id}` },
      text,
      people: 1,
      sources: [
        {
          text: date
            ? `Article, ${month(date, "short")}`
            : `Undated, read ${month(read ?? today, "short")}`,
          href: url,
          date,
        },
      ],
    });
    // A maker's own use says nothing about how others find it
    if (maker || counted.has(id)) continue;
    counted.add(id);
    // The other posts on their own site are theirs too, so that nobody counts twice
    const own = [...known].filter(
      ([page]) =>
        page === samePage(url) ||
        (siteOf(page) === siteOf(samePage(url)) && !/^gist\./.test(page)),
    );
    for (const [, before] of own)
      counts[before] = Math.max(0, counts[before] - 1);
    if (own.some(([, before]) => before === "left")) {
      counts.left++;
      continue;
    }
    counts[lane]++;
  }
  // What someone with a page here wrote is already told under their name
  const told = new Set(
    named.map(({ lane, url }) => `${lane} ${samePage(url)}`),
  );
  for (const lane of LANES)
    lanes[lane].push(
      ...(voices?.lanes[lane] ?? []).filter(
        ({ sources }) =>
          !sources.length ||
          !sources.every(({ href }) => told.has(`${lane} ${samePage(href)}`)),
      ),
    );

  // Their own words come first, because they were written for this page
  const toSaid = (line: VisitorLine): Said => ({
    person: {
      name: line.who,
      href: line.loadout
        ? loadoutPath(line.who)
        : `https://github.com/${line.who}`,
    },
    visitor: {
      more: [
        line.since &&
          `Since ${line.since.length > 4 ? month(`${line.since}-01`, "long") : line.since}.`,
        line.until &&
          `Stopped in ${line.until.length > 4 ? month(`${line.until}-01`, "long") : line.until}.`,
        line.instead && `Now uses ${line.instead.replace(/[.\s]+$/, "")}.`,
      ]
        .filter(Boolean)
        .join(" "),
      maker: line.maker,
      rival: line.rival,
    },
    text: line.text,
    people: 1,
    sources: [
      {
        text: `Their word, ${month(line.date, "short")}`,
        href: `${LINES_REPO}/issues/${line.issue}`,
        date: line.date,
      },
    ],
  });
  for (const lane of ["use", "left"] as const) {
    const lines = said.filter((line) => line.lane === lane);
    // Makers of this plugin or of a rival come last and don't count
    const interested = lines.filter(({ maker, rival }) => maker || rival);
    const others = lines.filter((line) => !interested.includes(line));
    lanes[lane].unshift(...others.map(toSaid));
    lanes[lane].push(...interested.map(toSaid));
    counts[lane] += others.length;
  }

  const total = counts.use + counts.left + counts.problem;
  const newest = [
    voices?.newest,
    ...[...named, ...said].map(({ date }) => date),
  ]
    .filter((date): date is string => !!date)
    .sort()
    .at(-1);
  const latest = newest ? `, most recently in ${month(newest, "long")}` : "";
  const note = !total
    ? ""
    : total < 4
      ? `That is only ${persons(total)}${latest}, so it may not be typical.`
      : `This is what we found in the forum, in articles, on Hacker News and in reports on GitHub${said.length ? ", with what visitors told us" : ""}${latest}. People often write because they switched or because something broke, so it doesn’t show how most people find it. We count each person once, even when several lines are about them.`;
  return {
    headline:
      !total && said.length
        ? `So far, only people who make ${plugin.name} or a similar plugin have written about it.`
        : headlineOf(
            plugin.name,
            counts,
            lanes.problem.reduce((sum, { people }) => sum + people, 0),
          ),
    note:
      total && total < 4 && counts.problem && !counts.use
        ? `${note} Many people only write when something breaks.`
        : note,
    lanes,
    chart: drawDots(lanes, today),
  };
}
