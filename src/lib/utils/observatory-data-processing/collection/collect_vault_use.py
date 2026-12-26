"""Counts how many public vaults on GitHub have each plugin turned on, by how recently they changed.

Saves only totals to src/lib/data/vault-use.json: no repository, owner or list of plugins is kept,
and nothing is written until every plugin is counted. GitHub's code search allows 10 searches a
minute and shows 1,000 results for each, so the vaults are asked for in slices by the size of their
plugin list. A full run takes about an hour and a half.

Usage: python collect_vault_use.py     (needs the GitHub CLI, signed in)

It counts the plugins that are in the file already. Add the id of another one there first.
"""

import json
import subprocess
import time
from datetime import date, datetime, timedelta
from pathlib import Path

FILE = Path(__file__).resolve().parents[3] / "data" / "vault-use.json"
WHERE = "filename:community-plugins.json path:.obsidian"
# Of the vaults, by the days since their last change
RANGES = {"quarter": 91, "year": 365, "all": None}
# GitHub shows 1,000 results, and its total is an estimate
MOST_RESULTS = 950
LARGEST_FILE = 400_000
SECONDS_PER_CODE_SEARCH = 6.4
SECONDS_PER_REPOSITORY_SEARCH = 2.1
REPOSITORIES_PER_SEARCH = 40


def search(kind, query, page=1, seconds=SECONDS_PER_CODE_SEARCH):
    for _ in range(8):
        result = subprocess.run(
            ["gh", "api", "-X", "GET", f"search/{kind}", "-H", "Accept: application/vnd.github.text-match+json",
             "-f", f"q={query}", "-F", "per_page=100", "-F", f"page={page}"],
            capture_output=True, text=True,
        )
        time.sleep(seconds)
        if result.returncode == 0:
            return json.loads(result.stdout)
        if "422" in result.stderr:
            return None
        print("Waiting:", result.stderr.strip()[:120], flush=True)
        time.sleep(20)
    raise SystemExit("GitHub kept refusing the search")


def lists(item, plugin):
    """Whether the file names exactly this plugin. The search also finds ids that only contain the words."""
    return any(f'"{plugin}"' in match["fragment"] for match in item.get("text_matches", []))


def find_vaults(plugin=None, low=0, high=LARGEST_FILE, search=search):
    """Vaults whose plugin list names the plugin, or every vault with a list: {id: full name}"""
    query = f'"{plugin}" {WHERE}' if plugin else WHERE
    sized = f"{query} size:{low}..{high}"
    first = search("code", sized)
    if first["total_count"] > MOST_RESULTS and high > low:
        # Nearly all lists are short, so a plain middle would hardly divide them
        middle = min((low + high) // 2, 1200) if high > 4000 and low < 1200 else (low + high) // 2
        return find_vaults(plugin, low, middle, search) | find_vaults(plugin, middle + 1, high, search)
    items, page = first["items"], 2
    while len(items) < first["total_count"] and page <= 10:
        more = search("code", sized, page)["items"]
        if not more:
            break
        items, page = items + more, page + 1
    return {
        item["repository"]["id"]: item["repository"]["full_name"]
        for item in items
        if plugin is None or lists(item, plugin)
    }


def last_changes(names, search=search):
    """The day of the last push to each repository: {id: date}"""
    if not names:
        return {}
    found = search("repositories", " ".join(f"repo:{name}" for name in names) + " fork:true",
                   seconds=SECONDS_PER_REPOSITORY_SEARCH)
    if found is not None:
        return {item["id"]: datetime.fromisoformat(item["pushed_at"][:19]).date() for item in found["items"]}
    # One of them is gone or its name is refused, so find out which
    if len(names) == 1:
        return {}
    half = len(names) // 2
    return last_changes(names[:half], search) | last_changes(names[half:], search)


def count_by_range(vaults, changed, today):
    """How many of these vaults changed within each range. One without a known day isn't counted."""
    known = [changed[vault] for vault in vaults if vault in changed]
    return {
        name: sum(days is None or day > today - timedelta(days=days) for day in known)
        for name, days in RANGES.items()
    }


def main():
    today = date.today()
    data = json.loads(FILE.read_text())
    vaults = find_vaults()
    print(f"{len(vaults)} vaults", flush=True)
    names, changed = list(vaults.values()), {}
    for start in range(0, len(names), REPOSITORIES_PER_SEARCH):
        changed |= last_changes(names[start:start + REPOSITORIES_PER_SEARCH])
    plugins = {}
    for plugin in data["plugins"]:
        plugins[plugin] = count_by_range(find_vaults(plugin), changed, today)
        print(plugin, plugins[plugin], flush=True)
    data = {"collected": today.isoformat(), "vaults": count_by_range(vaults, changed, today), "plugins": plugins}
    FILE.write_text(json.dumps(data, indent="\t") + "\n")


if __name__ == "__main__":
    main()
