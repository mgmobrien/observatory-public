import { error, json } from "@sveltejs/kit";
import { KEEPER } from "$lib/server/keeper";
import type { RequestHandler } from "./$types";

/** Thirty short needs and a few counts have about 3,000 */
const MAX_LENGTH = 20_000;

/**
 * Writes the notes of the weekly check of searches to the site's log, where whoever works on the
 * site can read them without getting near the keeper's keys. Only the keeper sends them. Anyone
 * could, so the keeper is asked first whether they really are its last ones.
 */
export const POST: RequestHandler = async ({ request }) => {
  const text = await request.text();
  if (text.length > MAX_LENGTH) throw error(413, "This is too long");
  const answer = await fetch(`${KEEPER}/api/searches/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: text,
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (answer?.status === 403)
    throw error(403, "Only our weekly check can send its notes");
  if (!answer?.ok) throw error(503, "We could not check these notes");
  console.log(`Weekly search notes: ${JSON.stringify(JSON.parse(text))}`);
  return json({ ok: true });
};
