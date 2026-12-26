/**
 * Copies the lines and the loadouts that visitors sent since the last update. When one of the files
 * can't be read, the one we have stays as it is. Runs every night, and by hand after something was
 * taken off in a hurry.
 *
 * Usage: npx tsx scripts/visitor-lines/fetch.ts
 */
import fs from "node:fs";
import { readLines } from "../../src/lib/visitor-lines";
import { readLoadouts } from "../../src/lib/visitor-loadouts";

const FROM =
  "https://raw.githubusercontent.com/mgmobrien/observatory-loadouts/main";
const MAX_BYTES = 5_000_000;

async function copy(
  file: string,
  to: string,
  read: (sent: unknown) => unknown[],
) {
  const from = `${FROM}/${file}`;
  const response = await fetch(from, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${from} answered ${response.status}`);
  const text = await response.text();
  if (text.length > MAX_BYTES)
    throw new Error(`${from} is over ${MAX_BYTES} bytes`);
  const sent: unknown = JSON.parse(text);
  if (!Array.isArray(sent)) throw new Error(`${from} is not a list`);
  const fit = read(sent);
  if (fit.length < sent.length)
    console.log(
      `::warning::Left out ${sent.length - fit.length} of ${file} that aren't fit to show`,
    );
  fs.writeFileSync(
    to,
    `[${fit.map((one) => `\n${JSON.stringify(one)}`).join(",")}\n]\n`,
  );
  console.log(`${fit.length} from visitors in ${file}`);
}

const done = await Promise.allSettled([
  copy("lines.json", "src/lib/data/visitor-lines.json", readLines),
  copy(
    "loadouts.json",
    "src/lib/data/observatory-derived/visitor-loadouts.json",
    readLoadouts,
  ),
]);
for (const result of done)
  if (result.status === "rejected") {
    console.error(result.reason);
    process.exitCode = 1;
  }
