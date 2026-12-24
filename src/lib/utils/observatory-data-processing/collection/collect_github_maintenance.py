#!/usr/bin/env python3
"""Collect GitHub maintenance data (repo, releases, contributors) for plugins.

One GraphQL query covers many repositories, so the whole directory (~12,000
plugins) fits inside the hourly allowance of the GITHUB_TOKEN that Actions
provides. The REST collectors need at least three requests per plugin, which is
about 36,000 requests against a limit of 1,000 an hour.

Each run fetches every plugin that has never been collected (most downloaded
first), then refreshes the plugins checked longest ago until --max-plugins is
reached. If the allowance or the time runs out, the run saves what it has and
stops, and the next run carries on from there. A query for 40 repositories takes
about 9 seconds, so the first full pass is spread over a few days.

Results live in one file, one plugin per line, so daily diffs stay small.

Each run also saves how often the newest release's main.js (the plugin's code)
and manifest.json (its version file) have been downloaded, in a file per day:
    "plugin-id": ["1.2.3", main.js downloads, manifest.json downloads]
Obsidian's published numbers follow manifest.json, which update checks also
fetch. GitHub only reports running totals, so past days cannot be collected
later. Only the newest release is asked for: with five or more per repository,
GitHub began cutting off answers for exceeding its per-query limits.
"""

import json
import os
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import click
import requests

RAW_DIR = Path(__file__).resolve().parents[3] / "data" / "observatory-raw"
METADATA_DIR = RAW_DIR / "obsidian-plugins-metadata"
DOWNLOADS_DIR = RAW_DIR / "obsidian-plugins-downloads"
OUTPUT_PATH = RAW_DIR / "github-maintenance" / "maintenance.json"
RELEASE_DOWNLOADS_DIR = RAW_DIR / "github-release-downloads"

GRAPHQL_URL = "https://api.github.com/graphql"
REPO_PATTERN = re.compile(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
MAX_ATTEMPTS = 4
MAX_RETRY_WAIT_SECONDS = 120

REPO_FIELDS = """
fragment RepoFields on Repository {
  nameWithOwner
  isArchived
  stargazerCount
  forkCount
  issues(states: OPEN) { totalCount }
  releases(first: 1, orderBy: {field: CREATED_AT, direction: DESC}) {
    totalCount
    nodes {
      tagName
      publishedAt
      main: releaseAssets(first: 1, name: "main.js") { nodes { downloadCount } }
      manifest: releaseAssets(first: 1, name: "manifest.json") { nodes { downloadCount } }
    }
  }
  defaultBranchRef {
    target {
      ... on Commit {
        committedDate
        history(first: 100, since: $since) {
          totalCount
          nodes { committedDate author { name user { login } } }
        }
      }
    }
  }
}
"""


class BudgetExhausted(Exception):
    """The API allowance is spent; keep what was collected and stop."""


class BatchTooLarge(Exception):
    """GitHub gave up on the query; a smaller batch may succeed."""


def latest_json(directory: Path) -> Any:
    files = sorted(directory.glob("*.json"))
    if not files:
        raise click.ClickException(f"No data files in {directory}")
    return json.loads(files[-1].read_text())


def load_plugins() -> List[Dict[str, str]]:
    """Current plugins with a usable repo, most downloaded first."""
    downloads = latest_json(DOWNLOADS_DIR)
    plugins = [
        {"id": p["id"], "repo": p["repo"]}
        for p in latest_json(METADATA_DIR)
        if REPO_PATTERN.match(p.get("repo") or "")
    ]
    plugins.sort(key=lambda p: (-downloads.get(p["id"], {}).get("downloads", 0), p["id"]))
    return plugins


def select_plugins(
    plugins: List[Dict[str, str]], records: Dict[str, Any], max_plugins: int
) -> List[Dict[str, str]]:
    """Everything new (or whose listed repo changed), then the oldest records."""

    def is_new(plugin: Dict[str, str]) -> bool:
        return records.get(plugin["id"], {}).get("listedRepo") != plugin["repo"]

    new = [p for p in plugins if is_new(p)]
    known = sorted(
        (p for p in plugins if not is_new(p)), key=lambda p: records[p["id"]]["checkedAt"]
    )
    return new + known[: max(0, max_plugins - len(new))]


def is_bot(author: Dict[str, Any]) -> bool:
    login = (author.get("user") or {}).get("login") or ""
    name = author.get("name") or ""
    return name.endswith("[bot]") or login.endswith("[bot]") or login == "actions-user"


def parse_repo(repo: Dict[str, Any], listed_repo: str, checked_at: str) -> Dict[str, Any]:
    head = (repo.get("defaultBranchRef") or {}).get("target") or {}
    history = head.get("history") or {"totalCount": 0, "nodes": []}
    human = [c for c in history["nodes"] if not is_bot(c.get("author") or {})]
    # Unlinked commit emails have no GitHub user, so fall back to the name.
    authors = {
        (c["author"].get("user") or {}).get("login") or c["author"].get("name")
        for c in human
        if c.get("author")
    }
    release = next(iter(repo["releases"]["nodes"]), None) or {}
    return {
        "listedRepo": listed_repo,
        "checkedAt": checked_at,
        "status": "ok",
        "repo": repo["nameWithOwner"],
        "archived": repo["isArchived"],
        "stars": repo["stargazerCount"],
        "forks": repo["forkCount"],
        "openIssues": repo["issues"]["totalCount"],
        "releases": repo["releases"]["totalCount"],
        "latestRelease": release.get("tagName"),
        "latestReleaseAt": release.get("publishedAt"),
        "lastCommitAt": head.get("committedDate"),
        # Null when the past year holds no commit by a person.
        "lastHumanCommitAt": max((c["committedDate"] for c in human), default=None),
        "commitsPastYear": history["totalCount"],
        # Counted over the 100 most recent commits of the past year.
        "contributorsPastYear": len(authors - {None}),
    }


def parse_release_downloads(repo: Dict[str, Any]) -> Optional[List[Any]]:
    """[tag, main.js downloads, manifest.json downloads]; None without a release."""
    release = next(iter(repo["releases"]["nodes"]), None)
    if not release:
        return None

    def count(asset: str) -> Optional[int]:
        return next((a["downloadCount"] for a in release[asset]["nodes"]), None)

    return [release["tagName"], count("main"), count("manifest")]


class GraphQLClient:
    def __init__(self, token: str, reserve: int):
        self.session = requests.Session()
        self.session.headers["Authorization"] = f"Bearer {token}"
        self.reserve = reserve
        self.remaining: Optional[int] = None
        self.points_used = 0

    def query(self, query: str, variables: Dict[str, Any]) -> Dict[str, Any]:
        if self.remaining is not None and self.remaining <= self.reserve:
            raise BudgetExhausted(f"{self.remaining} API points left")

        for attempt in range(MAX_ATTEMPTS):
            wait = 2**attempt
            try:
                response = self.session.post(
                    GRAPHQL_URL, json={"query": query, "variables": variables}, timeout=60
                )
            except requests.RequestException as error:
                print(f"Request failed: {error}")
                time.sleep(wait)
                continue

            if response.status_code == 401:
                raise click.ClickException("GitHub rejected the token (401)")
            if response.status_code in (502, 504):
                raise BatchTooLarge(f"HTTP {response.status_code}")
            if response.status_code in (403, 429):
                if response.headers.get("X-RateLimit-Remaining") == "0":
                    raise BudgetExhausted("hourly limit reached")
                wait = int(response.headers.get("Retry-After", 60))
                if wait > MAX_RETRY_WAIT_SECONDS:
                    raise BudgetExhausted(f"asked to wait {wait}s")
                print(f"HTTP {response.status_code}, waiting {wait}s: {response.text[:200]}")
                time.sleep(wait)
                continue
            if not response.ok:
                print(f"HTTP {response.status_code}: {response.text[:200]}")
                time.sleep(wait)
                continue

            # GitHub sometimes answers 200 with an empty or cut-off body.
            try:
                body = response.json()
            except ValueError:
                print(f"HTTP 200 with an unreadable body ({len(response.content)} bytes)")
                time.sleep(wait)
                continue
            errors = body.get("errors") or []
            if any(e.get("type") == "RATE_LIMITED" for e in errors):
                raise BudgetExhausted("hourly limit reached")
            if not body.get("data"):
                raise BatchTooLarge(json.dumps(errors)[:300])

            limit = body["data"]["rateLimit"]
            self.remaining = limit["remaining"]
            self.points_used += limit["cost"]
            return body

        raise BatchTooLarge(f"no usable answer after {MAX_ATTEMPTS} attempts")


def fetch_batch(
    client: GraphQLClient,
    batch: List[Dict[str, str]],
    since: str,
    checked_at: str,
    downloads: Dict[str, Any],
) -> Tuple[Dict[str, Any], List[str]]:
    """Return (records by plugin id, ids that failed and keep their old record).

    Release download counts are added to `downloads`.
    """
    lookups = "\n".join(
        f"r{i}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) {{ ...RepoFields }}"
        for i, (owner, name) in enumerate(p["repo"].split("/") for p in batch)
    )
    query = (
        "query($since: GitTimestamp!) { rateLimit { cost remaining } "
        + lookups + " }" + REPO_FIELDS
    )

    try:
        body = client.query(query, {"since": since})
    except BatchTooLarge as error:
        if len(batch) == 1:
            print(f"Skipping {batch[0]['id']}: {error}")
            return {}, [batch[0]["id"]]
        middle = len(batch) // 2
        records, failed = fetch_batch(client, batch[:middle], since, checked_at, downloads)
        try:
            more, more_failed = fetch_batch(
                client, batch[middle:], since, checked_at, downloads
            )
        except BudgetExhausted:
            # Keep the half that worked; the caller stops on its next query.
            client.remaining = 0
            return records, failed
        return {**records, **more}, failed + more_failed

    not_found = set()
    broken = set()
    for error in body.get("errors") or []:
        alias = (error.get("path") or [None])[0]
        (not_found if error.get("type") == "NOT_FOUND" else broken).add(alias)

    records: Dict[str, Any] = {}
    failed: List[str] = []
    for i, plugin in enumerate(batch):
        alias = f"r{i}"
        repo = body["data"].get(alias)
        if repo and alias not in broken:
            records[plugin["id"]] = parse_repo(repo, plugin["repo"], checked_at)
            counts = parse_release_downloads(repo)
            if counts:
                downloads[plugin["id"]] = counts
        elif alias in not_found:
            records[plugin["id"]] = {
                "listedRepo": plugin["repo"],
                "checkedAt": checked_at,
                "status": "not_found",
            }
        else:
            failed.append(plugin["id"])
    return records, failed


def save(records: Dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = ",\n".join(
        f"{json.dumps(plugin_id)}: {json.dumps(records[plugin_id], ensure_ascii=False)}"
        for plugin_id in sorted(records)
    )
    temporary = path.with_suffix(".tmp")
    temporary.write_text(f"{{\n{lines}\n}}\n")
    os.replace(temporary, path)


@click.command()
@click.option("--token", envvar=["OBSERVATORY_GITHUB_TOKEN", "GITHUB_TOKEN"], help="GitHub token")
@click.option("--max-plugins", default=2000, help="Target per run; new plugins are always included")
@click.option("--batch-size", default=40, help="Repositories per GraphQL query")
@click.option("--reserve", default=100, help="Stop when this many API points are left")
@click.option("--max-minutes", default=15, help="Stop after this many minutes")
@click.option("--sample", default=0, help="Only collect N plugins spread evenly across the download ranking")
@click.option("--plugins", "plugin_ids", default="", help="Only collect these plugin IDs (comma-separated)")
@click.option("--output", type=click.Path(path_type=Path), default=OUTPUT_PATH)
@click.option("--downloads-dir", type=click.Path(path_type=Path), default=RELEASE_DOWNLOADS_DIR)
def main(
    token: str,
    max_plugins: int,
    batch_size: int,
    reserve: int,
    max_minutes: int,
    sample: int,
    plugin_ids: str,
    output: Path,
    downloads_dir: Path,
) -> None:
    """Collect GitHub maintenance data for Obsidian plugins."""
    if not token:
        raise click.ClickException("GitHub token required: set GITHUB_TOKEN")

    plugins = load_plugins()
    records = json.loads(output.read_text()) if output.exists() else {}
    current_ids = {p["id"] for p in plugins}
    records = {k: v for k, v in records.items() if k in current_ids}

    if plugin_ids:
        wanted = {i.strip() for i in plugin_ids.split(",")}
        todo = [p for p in plugins if p["id"] in wanted]
    elif sample:
        step = max(1, len(plugins) // sample)
        todo = plugins[::step][:sample]
    else:
        todo = select_plugins(plugins, records, max_plugins)

    now = datetime.now(timezone.utc)
    checked_at = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    since = (now - timedelta(days=365)).strftime("%Y-%m-%dT%H:%M:%SZ")
    client = GraphQLClient(token, reserve)
    collected: Dict[str, Any] = {}
    downloads: Dict[str, Any] = {}
    failed: List[str] = []

    deadline = time.monotonic() + max_minutes * 60

    print(f"{len(plugins)} plugins in the directory, collecting {len(todo)}")
    for start in range(0, len(todo), batch_size):
        if time.monotonic() >= deadline:
            print(f"Stopping after {max_minutes} minutes; the next run continues from here.")
            break
        try:
            batch_records, batch_failed = fetch_batch(
                client, todo[start : start + batch_size], since, checked_at, downloads
            )
        except BudgetExhausted as reason:
            print(f"Stopping early ({reason}); the next run continues from here.")
            break
        collected.update(batch_records)
        failed.extend(batch_failed)

    records.update(collected)
    missing = sum(r["status"] == "not_found" for r in collected.values())
    print(
        f"Collected {len(collected)} of {len(todo)} "
        f"({missing} repos not found, {len(failed)} failed), "
        f"{client.points_used} API points used, {client.remaining} left, "
        f"{len(records)} of {len(plugins)} plugins covered"
    )
    if todo and not collected:
        raise click.ClickException("Nothing was collected")
    save(records, output)

    # A second run on the same day adds to that day's file.
    downloads_path = downloads_dir / f"release-downloads-{checked_at[:10]}.json"
    if downloads_path.exists():
        downloads = {**json.loads(downloads_path.read_text()), **downloads}
    if downloads:
        save(downloads, downloads_path)
    print(f"Release downloads saved for {len(downloads)} plugins in {downloads_path.name}")


if __name__ == "__main__":
    main()
