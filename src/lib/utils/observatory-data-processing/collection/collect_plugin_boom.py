"""Counts, month by month, what is happening around plugin making.

Saves only monthly totals to src/lib/data/plugin-boom.json: no repository, commit or person is kept.

- projects: new public GitHub projects that carry a topic, such as obsidian-plugin
- commits: public commits whose message mentions "obsidian plugin", and how many of those credit an
  AI tool as co-author
- kit: npm downloads of the `obsidian` package, which people install to build a plugin

A month is asked for once, from the 4th of the next month on, because npm may count the last days
late and a number is never asked for again. It saves after each number and continues where it stopped, so
running it again costs nothing until a new month has ended.

Usage: python collect_plugin_boom.py [--only projects commits kit]   (needs the GitHub CLI, signed in)
"""

import argparse
import calendar
import json
import os
import subprocess
import time
import urllib.request
from datetime import date, timedelta
from pathlib import Path

FILE = Path(__file__).resolve().parents[3] / "data" / "plugin-boom.json"
FIRST_MONTH = "2025-08"
# Days to wait after a month has ended, so that npm has counted all of it
SETTLING_DAYS = 3
# GitHub allows 30 searches a minute, but slows down accounts that keep near that for long
SECONDS_PER_SEARCH = 5

TOPICS = {
    "obsidian": "obsidian-plugin",
    "wordpress": "wordpress-plugin",
    "chrome": "chrome-extension",
    "vscode": "vscode-extension",
    "raycast": "raycast-extension",
    "neovim": "neovim-plugin",
}
MENTION = '"obsidian plugin"'
CREDITS = {
    "all": "",
    "claude": '"co-authored-by: claude"',
    "cursor": '"co-authored-by: cursor"',
    "copilot": '"co-authored-by: copilot"',
    "codex": '"co-authored-by: codex"',
}


def finished_months(today, first=FIRST_MONTH):
    """Every month from the first one up to the last that ended at least SETTLING_DAYS ago."""
    today -= timedelta(days=SETTLING_DAYS)
    year, month = map(int, first.split("-"))
    months = []
    while (year, month) < (today.year, today.month):
        months.append(f"{year}-{month:02}")
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return months


def days_of(month):
    year, number = map(int, month.split("-"))
    return f"{month}-01", f"{month}-{calendar.monthrange(year, number)[1]}"


def search_total(kind, query):
    """GitHub's total for a search, or None when it did not finish counting."""
    for _ in range(4):
        time.sleep(SECONDS_PER_SEARCH)
        result = subprocess.run(
            ["gh", "api", "-X", "GET", f"search/{kind}", "-f", f"q={query}", "-F", "per_page=1",
             "--jq", "[.total_count, .incomplete_results]"],
            capture_output=True, text=True,
        )
        if result.returncode == 0:
            total, incomplete = json.loads(result.stdout)
            if not incomplete:
                return total
        else:
            print("Waiting:", result.stderr.strip()[:120], flush=True)
            time.sleep(60)
    return None


def kit_downloads(month):
    start, end = days_of(month)
    url = f"https://api.npmjs.org/downloads/point/{start}:{end}/obsidian"
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            # npm answers 0 for days that it has not counted yet
            return json.load(response)["downloads"] or None
    except (OSError, KeyError, ValueError) as error:
        print(f"npm did not answer for {month}: {error}")
        return None


def questions(months):
    """Every number the file should hold: its group, its series, its month and how to get it."""
    for month in reversed(months):
        start, end = days_of(month)
        for name, topic in TOPICS.items():
            yield "projects", name, month, lambda t=topic, s=start, e=end: search_total(
                "repositories", f"topic:{t} created:{s}..{e}")
        for name, credit in CREDITS.items():
            yield "commits", name, month, lambda c=credit, s=start, e=end: search_total(
                "commits", f"{MENTION} {c} committer-date:{s}..{e}".replace("  ", " "))
        yield "kit", "obsidian", month, lambda m=month: kit_downloads(m)


def save(data, file=FILE):
    """Replaces the file in one step, because half a file would break the build of every page."""
    partial = file.with_suffix(".tmp")
    partial.write_text(json.dumps(data, indent="\t") + "\n")
    os.replace(partial, file)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="+", choices=["projects", "commits", "kit"])
    only = parser.parse_args().only
    data = json.loads(FILE.read_text()) if FILE.exists() else {}
    unanswered = 0
    for group, name, month, ask in questions(finished_months(date.today())):
        series = data.setdefault(group, {}).setdefault(name, {})
        if month in series or (only and group not in only):
            continue
        total = ask()
        if total is None:
            unanswered += 1
            continue
        series[month] = total
        data[group][name] = dict(sorted(series.items()))
        data["collected"] = date.today().isoformat()
        save(data)
    print(f"Done, {unanswered} numbers still missing")


if __name__ == "__main__":
    main()
