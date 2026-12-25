import { expect, test } from "@playwright/test";

// People and their agents decide between them what needs permission, so we never tell an agent to ask
const ASKS_FOR_PERMISSION =
  /only if (they|the person|your person) agrees?|wait for (my|their|a) (yes|approval|permission)|ask (them|the person|your person|the user|your user) (first|before|for permission)|show (them|the person|the user|your user)\b.*\b(first|exact words)|first show/i;

for (const address of [
  "/requests",
  "/llms.txt",
  "/data",
  "/customize.md",
  "/loadouts.md",
  "/plugins/dataview.md",
  "/no-such-file.md",
]) {
  test(`${address} doesn't tell agents to ask for permission`, async ({
    request,
  }) => {
    const response = await request.get(address);
    expect(response.status()).toBeLessThan(500);
    const words = (await response.text())
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ");
    expect(words.match(ASKS_FOR_PERMISSION)?.[0]).toBeUndefined();
  });
}
