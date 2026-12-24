"""Counts the public vaults on GitHub that list two plugins together.

Saves only totals to src/lib/data/plugin-pairs.json: no repository, owner or list of plugins is kept.
GitHub's code search allows 10 searches a minute, so a full run over 60 plugins takes about three
hours. It saves after each pair and continues where it stopped.

Usage: python collect_plugin_pairs.py [--minutes 60]     (needs the GitHub CLI, signed in)

"alone" holds the plugins to compare, most common first, with the number of vaults that list each.
Leave out plugins whose id is an ordinary word, such as "calendar", because the search also finds
that word inside other ids.
"""

import argparse
import json
import subprocess
import time
from datetime import date
from pathlib import Path

FILE = Path(__file__).resolve().parents[3] / "data" / "plugin-pairs.json"
SECONDS_PER_SEARCH = 6.4
WHERE = "filename:community-plugins.json path:.obsidian"


def missing_pairs(data):
    """Pairs without a total. Each plugin is compared with all the more common ones before the next."""
    ids = list(data["alone"])
    return [
        f"{first}|{second}"
        for i, second in enumerate(ids)
        for first in ids[:i]
        if f"{first}|{second}" not in data["together"]
    ]


def count_vaults(pair):
    """GitHub's estimate of the vaults that list both, or None when it did not finish counting."""
    terms = " ".join(f'"{plugin}"' for plugin in pair.split("|"))
    for _ in range(5):
        result = subprocess.run(
            ["gh", "api", "-X", "GET", "search/code", "-f", f"q={terms} {WHERE}", "-F", "per_page=1",
             "--jq", "[.total_count, .incomplete_results]"],
            capture_output=True, text=True,
        )
        if result.returncode == 0:
            total, incomplete = json.loads(result.stdout)
            return None if incomplete else total
        print("Waiting:", result.stderr.strip()[:120], flush=True)
        time.sleep(61)
    raise SystemExit("GitHub kept refusing the search")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--minutes", type=float, default=60)
    stop = time.time() + parser.parse_args().minutes * 60
    data = json.loads(FILE.read_text())
    for pair in missing_pairs(data):
        started = time.time()
        if started > stop:
            break
        total = count_vaults(pair)
        if total is not None:
            data["together"][pair] = total
            data["collected"] = date.today().isoformat()
            FILE.write_text(json.dumps(data, indent="\t") + "\n")
        time.sleep(max(0, SECONDS_PER_SEARCH - (time.time() - started)))
    print(f"{len(data['together'])} pairs counted, {len(missing_pairs(data))} to go")


if __name__ == "__main__":
    main()
