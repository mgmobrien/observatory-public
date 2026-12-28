import { isJson, json, refuse } from "../../lib/http.js";
import { SEARCH_NOTES } from "../../lib/searches/index.js";
import { listFiles, readFile } from "../../lib/storage.js";

/**
 * Says whether these are the notes of the last weekly check, and nothing else about them. The site
 * asks before it writes notes to its log, because anyone can send it some.
 */
export async function POST(request: Request) {
  if (!isJson(request)) return refuse(415, "Send JSON");
  const sent = await request.json().catch(() => null);
  const last = (await listFiles(SEARCH_NOTES)).sort().at(-1);
  const isOurs =
    !!last && JSON.stringify(sent) === JSON.stringify(await readFile(last));
  return isOurs
    ? json({ ok: true })
    : refuse(403, "These are not our last notes");
}
