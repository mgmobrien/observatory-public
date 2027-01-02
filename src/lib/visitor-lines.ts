/**
 * Lines that visitors add about plugins they use or stopped using. They send them through forms in
 * a public GitHub repository, where a program checks each one. docs/visitor-lines.md has the rules.
 *
 * Imports here are relative because the build script runs outside Vite.
 */

export const LINES_REPO = "https://github.com/mgmobrien/observatory-loadouts";

/** As saved in lines.json by the check in that repository */
export interface SavedLine {
  plugin: string;
  lane: "use" | "left";
  text: string;
  /** A year or a month */
  since?: string;
  /** When they stopped, a year or a month */
  until?: string;
  instead?: string;
  who: string;
  id: number;
  /** They said that they help make the plugin, or they work at System 3 and it is ours */
  maker?: true;
  /** It comes from a whole loadout, which has a page */
  loadout?: true;
  date: string;
  issue: number;
}

export interface VisitorLine extends Omit<SavedLine, "plugin" | "id"> {
  /** The name of a plugin they make for the same job, which readers should know */
  rival?: string;
}

export const MAX_TEXT = 280;
export const plain = (value: unknown, max: number): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  [...value].length <= max &&
  !/[\p{Cc}\p{Cf}]|:\/\/|<\/?[a-z!]/iu.test(value);
/** A year or a month */
export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^20\d\d(-(0[1-9]|1[0-2]))?$/.test(value);
export const isDay = (value: unknown): value is string =>
  typeof value === "string" &&
  /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(value);
export const isLogin = (value: unknown): value is string =>
  typeof value === "string" && /^[a-z\d][a-z\d-]{0,38}$/i.test(value);

/**
 * The lines that are fit to show. The other repository checks them too. This check is for the day
 * when something gets past it.
 */
export function readLines(file: unknown): SavedLine[] {
  if (!Array.isArray(file)) return [];
  const seen = new Set<string>();
  const lines: SavedLine[] = [];
  for (const line of file) {
    if (!line || typeof line !== "object") continue;
    const { plugin, lane, text, since, until, instead, who, id, date, issue } = line;
    const fit =
      typeof plugin === "string" &&
      /^[\w.-]{1,100}$/.test(plugin) &&
      (lane === "use" || lane === "left") &&
      plain(text, MAX_TEXT) &&
      (since === undefined || isMonth(since)) &&
      (until === undefined || isMonth(until)) &&
      (instead === undefined || plain(instead, 60)) &&
      isLogin(who) &&
      Number.isInteger(id) &&
      Number.isInteger(issue) &&
      isDay(date);
    // One line for each person and plugin
    const key = `${plugin} ${id}`;
    if (!fit || seen.has(key)) continue;
    seen.add(key);
    // Only what we know, so that nothing else in the file gets into our data
    lines.push({
      plugin,
      lane,
      text,
      ...(since && { since }),
      ...(until && { until }),
      ...(instead && { instead }),
      who,
      id,
      ...(line.maker === true && { maker: true as const }),
      ...(line.loadout === true && { loadout: true as const }),
      date,
      issue,
    });
  }
  return lines;
}

/** Lines for each plugin, newest first, with the marks that readers should see */
export function linesByPlugin(
  file: unknown,
  plugins: Record<
    string,
    { name?: string; repo?: string; subcategories?: string[] }
  >,
): Map<string, VisitorLine[]> {
  const ownerOf = (id: string) =>
    plugins[id]?.repo?.split("/")[0].toLowerCase();
  const made = new Map<string, string[]>();
  for (const id of Object.keys(plugins)) {
    const owner = ownerOf(id);
    if (owner) made.set(owner, [...(made.get(owner) ?? []), id]);
  }
  const found = new Map<string, VisitorLine[]>();
  const newestFirst = readLines(file).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  for (const { plugin, id: _, ...line } of newestFirst) {
    if (!Object.hasOwn(plugins, plugin)) continue;
    const login = line.who.toLowerCase();
    const jobs = plugins[plugin].subcategories ?? [];
    const maker = line.maker || ownerOf(plugin) === login;
    const rival =
      !maker &&
      made
        .get(login)
        ?.find((id) =>
          plugins[id].subcategories?.some((job) => jobs.includes(job)),
        );
    const { maker: __, ...rest } = line;
    found.set(plugin, [
      ...(found.get(plugin) ?? []),
      {
        ...rest,
        ...(maker && { maker }),
        ...(rival && { rival: plugins[rival].name ?? rival }),
      },
    ]);
  }
  return found;
}

/** A form on GitHub with the plugin filled in */
export const formFor = (
  form: "use" | "stopped" | "remove" | "report",
  plugin?: string,
) => {
  const file = {
    use: "1-use",
    stopped: "2-stopped",
    remove: "3-remove",
    report: "4-report",
  }[form];
  const filled = plugin
    ? `&${form === "report" ? "line" : "plugin"}=${encodeURIComponent(plugin)}`
    : "";
  return `${LINES_REPO}/issues/new?template=${file}.yml${filled}`;
};

/** The same form with someone's words filled in, so that only "Create" is left to press on GitHub */
export const formWith = (
	form: 'use' | 'stopped',
	plugin: string,
	{ why, instead }: { why: string; instead?: string }
) =>
	`${formFor(form, plugin)}&why=${encodeURIComponent(why.trim())}${
		form === 'stopped' && instead?.trim() ? `&instead=${encodeURIComponent(instead.trim())}` : ''
	}`;

/**
 * What to change before sending, or nothing. The check in the other repository has all the rules,
 * and this only saves people a trip there for the two that come up most.
 */
export function adviceOn(text: string): string | undefined {
	if ((text.match(/\p{L}/gu) ?? []).length < 10) return 'Write a few words first.';
	if (/:\/\/|www\.|[^\s@]+@[^\s@]+\.[^\s@]+/i.test(text)) return 'Leave out links and email addresses.';
	if (/(?<![\p{L}\d_])@[a-z\d]/iu.test(text)) return 'Leave out the @, because GitHub would write to that person.';
}

export const FOR_AGENTS = "https://observatory.md/loadouts.md";
