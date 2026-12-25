/**
 * Copies the lines that visitors added since the last update. When they can't be read, the ones we
 * have stay as they are. Runs every night, and by hand after a line was taken off in a hurry.
 *
 * Usage: npx tsx scripts/visitor-lines/fetch.ts
 */
import fs from "node:fs";
import { readLines } from "../../src/lib/visitor-lines";

const FROM =
  "https://raw.githubusercontent.com/mgmobrien/observatory-loadouts/main/lines.json";
const TO = "src/lib/data/visitor-lines.json";
const MAX_BYTES = 5_000_000;

const response = await fetch(FROM, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`${FROM} answered ${response.status}`);
const text = await response.text();
if (text.length > MAX_BYTES)
  throw new Error(`${FROM} is over ${MAX_BYTES} bytes`);
const sent: unknown = JSON.parse(text);
if (!Array.isArray(sent)) throw new Error(`${FROM} is not a list`);
const lines = readLines(sent);
if (lines.length < sent.length)
  console.log(
    `::warning::Left out ${sent.length - lines.length} lines that aren't fit to show`,
  );
fs.writeFileSync(
  TO,
  `[${lines.map((line) => `\n${JSON.stringify(line)}`).join(",")}\n]\n`,
);
console.log(`${lines.length} lines from visitors`);
