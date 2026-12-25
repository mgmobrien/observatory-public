#!/usr/bin/env python3
"""Collect what plugin makers wrote about each release on GitHub.

Each run first refreshes plugins that Obsidian says were updated since their notes
were collected, then fetches the full history of plugins never collected, most
downloaded first. If the time or the API allowance runs out, it saves what it has
and the next run carries on, so the first full pass takes many nights.

Results live in one file per plugin, newest release first, so a daily commit only
touches plugins that changed:
    {"repo", "status", "checkedAt", "obsidianUpdated", "releases":
        [{"tag", "name", "publishedAt", "prerelease", "notes"}]}

The notes are written by strangers. Store them as they are, except for anything that
looks like a password, treat them as data, and never put them in a page as HTML.
"""

import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import click

from collect_github_maintenance import (
    DOWNLOADS_DIR,
    RAW_DIR,
    BatchTooLarge,
    BudgetExhausted,
    GraphQLClient,
    latest_json,
    load_plugins,
)

sys.path.append(str(Path(__file__).resolve().parents[1] / "processing"))
from plugin_listing import is_blocked  # noqa: E402

OUTPUT_DIR = RAW_DIR / "github-release-notes"
# An id becomes a file name, so it must not reach outside the folder.
ID_PATTERN = re.compile(r"^[^/\\\x00.][^/\\\x00]*$")

PAGE_SIZE = 100
REFRESH_SIZE = 10
REFRESH_BATCH = 10
MAX_PAGES = 20
# The longest of 43,000 notes from 2025 had 42,638 characters, and 95% had under 1,010.
MAX_NOTE_LENGTH = 20_000

# Makers sometimes publish a key in their own notes. We don't spread it further.
SECRETS = re.compile(
    r"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|\bsk-[A-Za-z0-9_-]{32,}|AKIA[0-9A-Z]{16}"
    r"|AIza[\w-]{35}|xox[baprs]-[\w-]{10,}|eyJ[\w-]{20,}\.eyJ[\w-]{20,}(?:\.[\w-]+)?"
    r"|-----BEGIN [A-Z ]*PRIVATE KEY-----"
)

RELEASE_FIELDS = """
fragment ReleaseFields on ReleaseConnection {
  pageInfo { hasNextPage endCursor }
  nodes { tagName name publishedAt isPrerelease isDraft description }
}
"""


def parse_release(node: Dict[str, Any]) -> Dict[str, Any]:
    notes = (node.get("description") or "").replace("\r\n", "\n").strip()
    notes = SECRETS.sub("[removed]", notes)
    release = {
        "tag": node["tagName"],
        "name": (node.get("name") or "").strip(),
        "publishedAt": node["publishedAt"],
        "prerelease": node["isPrerelease"],
        "notes": notes[:MAX_NOTE_LENGTH],
    }
    if len(notes) > MAX_NOTE_LENGTH:
        release["cut"] = True
    return release


def merge(old: List[Dict[str, Any]], new: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Newest first. A release deleted on GitHub stays, and an edited one is replaced."""
    by_tag = {r["tag"]: r for r in old}
    by_tag.update({r["tag"]: r for r in new})
    return sorted(by_tag.values(), key=lambda r: (r["publishedAt"], r["tag"]), reverse=True)


def lookup(alias: str, repo: str, size: int, after: Optional[str] = None) -> str:
    owner, name = repo.split("/")
    cursor = f", after: {json.dumps(after)}" if after else ""
    return (
        f"{alias}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) {{ "
        f"releases(first: {size}{cursor}, orderBy: {{field: CREATED_AT, direction: DESC}}) "
        "{ ...ReleaseFields } }"
    )


def fetch(client: Any, lookups: List[str]) -> Tuple[Dict[str, Any], set]:
    """Return (release connections by alias, aliases whose repository is gone)."""
    body = client.query(
        "query { rateLimit { cost remaining } " + "\n".join(lookups) + " }" + RELEASE_FIELDS, {}
    )
    gone, broken = set(), set()
    for error in body.get("errors") or []:
        alias = (error.get("path") or [None])[0]
        (gone if error.get("type") == "NOT_FOUND" else broken).add(alias)
    found = {
        alias: repo["releases"]
        for alias, repo in body["data"].items()
        if alias != "rateLimit" and repo and alias not in broken
    }
    return found, gone


def published(connection: Dict[str, Any]) -> List[Dict[str, Any]]:
    return [parse_release(n) for n in connection["nodes"] if n["publishedAt"] and not n["isDraft"]]


def fetch_all(client: Any, repo: str) -> Optional[List[Dict[str, Any]]]:
    """Every release of one repository, or None when the repository is gone."""
    releases: List[Dict[str, Any]] = []
    after, size = None, PAGE_SIZE
    pages = 0
    while pages < MAX_PAGES:
        try:
            found, gone = fetch(client, [lookup("r0", repo, size, after)])
        except BatchTooLarge:
            if size <= 10:
                raise
            size //= 3
            continue
        if "r0" in gone:
            return None
        if "r0" not in found:
            raise BatchTooLarge("no answer for this repository")
        releases += published(found["r0"])
        pages += 1
        page = found["r0"]["pageInfo"]
        if not page["hasNextPage"]:
            break
        after = page["endCursor"]
    return merge([], releases)


def without_blocked(plugins: List[Dict[str, str]], output: Path) -> List[Dict[str, str]]:
    """Leave out the plugins on the block list, and remove what was collected before they were on it."""
    kept = []
    for plugin in plugins:
        if is_blocked(plugin["id"], plugin["repo"]):
            (output / f"{plugin['id']}.json").unlink(missing_ok=True)
        else:
            kept.append(plugin)
    return kept


def save(record: Dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(record, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    os.replace(temporary, path)


def collect(
    client: Any,
    plugins: List[Dict[str, str]],
    updated: Dict[str, Optional[int]],
    output: Path,
    checked_at: str,
    deadline: float,
) -> Dict[str, int]:
    """Collect until everything is done, or time or allowance runs out."""
    known: Dict[str, Dict[str, Any]] = {}
    for plugin in plugins:
        path = output / f"{plugin['id']}.json"
        if path.exists():
            known[plugin["id"]] = json.loads(path.read_text(encoding="utf-8"))

    def current(plugin: Dict[str, str]) -> bool:
        record = known.get(plugin["id"])
        return record is not None and record["repo"] == plugin["repo"]

    stale = [
        p
        for p in plugins
        if current(p) and known[p["id"]]["obsidianUpdated"] != updated.get(p["id"])
    ]
    new = [p for p in plugins if not current(p)]
    counts = {"stale": len(stale), "refreshed": 0, "new": len(new), "added": 0, "failed": 0}

    def store(plugin: Dict[str, str], releases: Optional[List[Dict[str, Any]]]) -> None:
        old = known[plugin["id"]]["releases"] if current(plugin) else []
        save(
            {
                "repo": plugin["repo"],
                "status": "not_found" if releases is None else "ok",
                "checkedAt": checked_at,
                "obsidianUpdated": updated.get(plugin["id"]),
                "releases": old if releases is None else merge(old, releases),
            },
            output / f"{plugin['id']}.json",
        )

    def fetch_in_full(plugin: Dict[str, str], counter: str) -> None:
        try:
            store(plugin, fetch_all(client, plugin["repo"]))
            counts[counter] += 1
        except BatchTooLarge as error:
            print(f"Skipping {plugin['id']}: {error}")
            counts["failed"] += 1

    try:
        for start in range(0, len(stale), REFRESH_BATCH):
            if time.monotonic() >= deadline:
                raise BudgetExhausted("out of time")
            batch = stale[start : start + REFRESH_BATCH]
            try:
                found, gone = fetch(
                    client,
                    [lookup(f"r{i}", p["repo"], REFRESH_SIZE) for i, p in enumerate(batch)],
                )
            except BatchTooLarge:
                found, gone = {}, set()
            for i, plugin in enumerate(batch):
                alias = f"r{i}"
                if alias in gone:
                    store(plugin, None)
                    counts["refreshed"] += 1
                    continue
                if alias in found:
                    releases = published(found[alias])
                    tags = {r["tag"] for r in known[plugin["id"]]["releases"]}
                    # Without an overlap there may be more new releases than were asked for
                    if not found[alias]["pageInfo"]["hasNextPage"] or any(
                        r["tag"] in tags for r in releases
                    ):
                        store(plugin, releases)
                        counts["refreshed"] += 1
                        continue
                fetch_in_full(plugin, "refreshed")
        for plugin in new:
            if time.monotonic() >= deadline:
                raise BudgetExhausted("out of time")
            fetch_in_full(plugin, "added")
    except BudgetExhausted as reason:
        print(f"Stopping early ({reason}); the next run continues from here.")
    return counts


@click.command()
@click.option("--token", envvar=["OBSERVATORY_GITHUB_TOKEN", "GITHUB_TOKEN"], help="GitHub token")
@click.option("--reserve", default=500, help="Leave this many API points for other jobs")
@click.option("--max-minutes", default=15, help="Stop after this many minutes")
@click.option("--plugins", "plugin_ids", default="", help="Only these plugin ids (comma-separated)")
@click.option("--sample", default=0, help="Only N plugins spread evenly across the download ranking")
@click.option("--output", type=click.Path(path_type=Path), default=OUTPUT_DIR)
def main(
    token: str, reserve: int, max_minutes: int, plugin_ids: str, sample: int, output: Path
) -> None:
    """Collect GitHub release notes for Obsidian plugins."""
    if not token:
        raise click.ClickException("GitHub token required: set GITHUB_TOKEN")

    plugins = [p for p in load_plugins() if ID_PATTERN.match(p["id"])]
    plugins = without_blocked(plugins, output)
    if plugin_ids:
        wanted = {i.strip() for i in plugin_ids.split(",")}
        plugins = [p for p in plugins if p["id"] in wanted]
    elif sample:
        plugins = plugins[:: max(1, len(plugins) // sample)][:sample]
    updated = {i: s.get("updated") for i, s in latest_json(DOWNLOADS_DIR).items()}

    client = GraphQLClient(token, reserve)
    checked_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    counts = collect(
        client, plugins, updated, output, checked_at, time.monotonic() + max_minutes * 60
    )
    print(
        f"Refreshed {counts['refreshed']} of {counts['stale']} updated plugins, "
        f"added {counts['added']} of {counts['new']} not collected before, "
        f"{counts['failed']} failed, "
        f"{client.points_used} API points used, {client.remaining} left"
    )
    if counts["failed"] and not counts["refreshed"] + counts["added"]:
        raise click.ClickException("Nothing was collected")


if __name__ == "__main__":
    main()
