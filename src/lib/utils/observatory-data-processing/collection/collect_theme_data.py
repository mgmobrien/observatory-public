"""Save today's Obsidian theme list and theme download counts.

Writes one file of each kind per day, under src/lib/data/observatory-raw/:

  obsidian-themes-metadata/metadata-YYYY-MM-DD.json
      Obsidian's list of community themes, exactly as published.
  obsidian-themes-downloads/downloads-YYYY-MM-DD.json
      {"fetched_at", "source", "downloads": {theme name: total downloads}}

Themes have no id, so the name is the key in both files.

Obsidian keeps the list in git, so a missed list can be recovered later. It
publishes only the current download counts, so a missed day of counts is gone.

Reading the counts:
  - A missing file, or a theme missing from a file, means "unknown", never zero.
  - The counts also cover names that are not in the theme list.
  - Dates are Pacific days, like the plugin files. The counts are live, so use
    fetched_at when the exact time between two days matters.
  - A new theme that reuses a retired theme's name can inherit its downloads:
    https://forum.obsidian.md/t/117014
"""

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

LIST_URL = "https://raw.githubusercontent.com/obsidianmd/obsidian-releases/HEAD/community-css-themes.json"
DOWNLOADS_URL = "https://releases.obsidian.md/stats/theme"
RAW_DATA_DIR = Path(__file__).resolve().parents[3] / "data" / "observatory-raw"

# A response covering less than this share of the previous day is treated as broken.
MIN_SHARE_OF_PREVIOUS = 0.8


class BadData(Exception):
    """The response is not something we should record."""


def fetch_json(url, attempts=4):
    for attempt in range(1, attempts + 1):
        try:
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError) as error:
            if attempt == attempts:
                raise BadData(f"{url}: {error}") from error
            time.sleep(5 * 2 ** (attempt - 1))


def parse_list(data):
    if not isinstance(data, list) or not data:
        raise BadData("theme list: expected a non-empty list")
    for theme in data:
        if not isinstance(theme, dict) or not theme.get("name") or not theme.get("repo"):
            raise BadData(f"theme list: entry without a name or repo: {theme!r}")
    return data


def parse_downloads(data):
    if not isinstance(data, dict) or not data:
        raise BadData("theme downloads: expected a non-empty object")
    counts = {}
    for name, entry in data.items():
        count = entry.get("download") if isinstance(entry, dict) else None
        if type(count) is not int or count < 0:
            raise BadData(f"theme downloads: no valid count for {name!r}: {entry!r}")
        counts[name] = count
    return counts


def check_against_previous(kind, size, previous_size):
    if previous_size and size < previous_size * MIN_SHARE_OF_PREVIOUS:
        raise BadData(f"theme {kind}: only {size} entries, the last saved day had {previous_size}")


def previous_file(directory, kind, date):
    earlier = [p for p in directory.glob(f"{kind}-*.json") if p.stem < f"{kind}-{date}"]
    return max(earlier, default=None)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    temporary.replace(path)


def collect_list(path, now):
    themes = parse_list(fetch_json(LIST_URL))
    previous = previous_file(path.parent, "metadata", now_date(now))
    check_against_previous("list", len(themes), previous and len(json.loads(previous.read_text(encoding="utf-8"))))
    write_json(path, themes)
    return len(themes)


def collect_downloads(path, now):
    counts = parse_downloads(fetch_json(DOWNLOADS_URL))
    previous = previous_file(path.parent, "downloads", now_date(now))
    check_against_previous(
        "downloads", len(counts), previous and len(json.loads(previous.read_text(encoding="utf-8"))["downloads"])
    )
    write_json(
        path,
        {
            "fetched_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": DOWNLOADS_URL,
            "downloads": counts,
        },
    )
    return len(counts)


def now_date(now):
    return now.astimezone(ZoneInfo("America/Los_Angeles")).strftime("%Y-%m-%d")


def collect(output_dir, now):
    """Save whatever today still lacks. Returns the problems found.

    The two files are independent: if one source fails, the other is still saved.
    """
    date = now_date(now)
    problems = []
    for kind, collector in (("metadata", collect_list), ("downloads", collect_downloads)):
        path = output_dir / f"obsidian-themes-{kind}" / f"{kind}-{date}.json"
        if path.exists():
            print(f"{path.name}: already saved")
            continue
        try:
            print(f"{path.name}: saved {collector(path, now)} themes")
        except BadData as error:
            problems.append(str(error))
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--output-dir", type=Path, default=RAW_DATA_DIR)
    args = parser.parse_args()
    problems = collect(args.output_dir, datetime.now(timezone.utc))
    for problem in problems:
        print(f"::error::{problem}")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
