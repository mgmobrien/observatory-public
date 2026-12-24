#!/usr/bin/env python3
"""Collect who makes which plugins, for the pages at /makers.

It covers every GitHub account that owns a plugin, counting plugins that have
left Obsidian's list, and shares its GraphQL client with
collect_github_maintenance.py. Two files come out of it, one line per record so
that daily diffs stay small:

makers.json, by account in lowercase
    Whether it is a person or an organization, its most starred and most recent
    repositories, and under "unlisted" its Obsidian plugins that are not in
    Obsidian's list. Nothing from a profile: no location, email or biography. An Obsidian plugin is a repository
    with a manifest.json that has an id and a minAppVersion. Forks and templates
    are left out. Accounts are never dropped, because their pages must keep
    working when they later have fewer plugins.

    GitHub's API takes seconds to read files from many repositories, so manifests
    and READMEs come from raw.githubusercontent.com, which answers about 200 a
    second and doesn't count against the API's allowance.

links.json
    "plugin-id": the people with commits in its repository, and how many each.
    "@login": the public members of an organization.
    Only people who own a plugin themselves are saved. Everyone else is dropped,
    because the site has no reason to keep a record of them.
"""

import json
import re
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

import click
import requests
from collect_github_maintenance import (
    DOWNLOADS_DIR,
    METADATA_DIR,
    RAW_DIR,
    REPO_PATTERN,
    BatchTooLarge,
    BudgetExhausted,
    GraphQLClient,
    latest_json,
    save,
)

OUTPUT_PATH = RAW_DIR / "github-makers" / "makers.json"
LINKS_NAME = "links.json"
# GitHub logins of people who asked to have their page removed, in lowercase
REMOVED_PATH = Path(__file__).resolve().parents[5] / "src/lib/data/removed-makers.json"
DEPARTED_PATH = Path(__file__).resolve().parents[5] / "static/observatory/departed-plugins.json"
REST_URL = "https://api.github.com"
RAW_URL = "https://raw.githubusercontent.com"
READERS = 16
ASKERS = 6
# The template that new plugins start from, and copies that never got a name of their own
SAMPLE_PATTERN = re.compile(r"sample[-_ ]?plugin|plugin[-_ ]?(template|sample|boilerplate|starter)", re.I)

ACCOUNT_FIELDS = """
fragment RepositoryFields on Repository {
  name description stargazerCount pushedAt createdAt isArchived
  primaryLanguage { name }
}
fragment AccountFields on RepositoryOwner {
  __typename
  login
  popular: repositories(
    first: 10, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER,
    orderBy: {field: STARGAZERS, direction: DESC}
  ) { totalCount nodes { ...RepositoryFields } }
  recent: repositories(
    first: 10, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER,
    orderBy: {field: PUSHED_AT, direction: DESC}
  ) { nodes { ...RepositoryFields } }
  all: repositories(
    first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER,
    orderBy: {field: PUSHED_AT, direction: DESC}
  ) {
    nodes { name isTemplate }
  }
}
"""

UNLISTED_FIELDS = """
fragment UnlistedFields on Repository {
  ...RepositoryFields
  releases(first: 1, orderBy: {field: CREATED_AT, direction: DESC}) {
    totalCount nodes { tagName publishedAt isPrerelease }
  }
}
fragment RepositoryFields on Repository {
  name description stargazerCount pushedAt createdAt isArchived
  primaryLanguage { name }
}
"""


def plugin_repos(listed: List[Dict[str, Any]], departed: Dict[str, Any]) -> Dict[str, str]:
    """Repository by plugin id, for listed and departed plugins."""
    repos = {plugin_id: p.get("repo") for plugin_id, p in departed.items()}
    repos.update({p["id"]: p.get("repo") for p in listed})
    return {plugin_id: repo for plugin_id, repo in repos.items() if REPO_PATTERN.match(repo or "")}


def find_makers(repos: Dict[str, str], downloads: Dict[str, int]) -> List[str]:
    """Lowercase logins that own a plugin, those with the most downloads first."""
    totals: Counter = Counter()
    for plugin_id, repo in repos.items():
        totals[repo.split("/")[0].lower()] += downloads.get(plugin_id, 0)
    return sorted(totals, key=lambda login: (-totals[login], login))


def without_removed(
    records: Dict[str, Any], links: Dict[str, Any], repos: Dict[str, str], removed: Set[str]
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """What was saved before, without the accounts of people who asked to be removed."""

    def keeps(key: str) -> bool:
        owner = key[1:] if key.startswith("@") else repos.get(key, "").split("/")[0]
        return owner.lower() not in removed

    def others(people: Any) -> Any:
        if isinstance(people, list):
            return [login for login in people if login.lower() not in removed]
        return {login: n for login, n in people.items() if login.lower() not in removed}

    return (
        {login: record for login, record in records.items() if login not in removed},
        {k: {**link, "people": others(link["people"])} for k, link in links.items() if keeps(k)},
    )


def is_complete(record: Optional[Dict[str, Any]]) -> bool:
    return bool(record) and (record["status"] != "ok" or "unlisted" in record)


def select_makers(
    makers: List[str], records: Dict[str, Any], max_refresh: int, fresh_after: str
) -> List[str]:
    """Everyone new, then the records checked longest ago, unless they are still fresh.

    A record from before unlisted plugins were collected counts as new.
    """
    new = [login for login in makers if not is_complete(records.get(login))]
    known = sorted(
        (
            login
            for login in makers
            if is_complete(records.get(login)) and records[login]["checkedAt"] < fresh_after
        ),
        key=lambda login: records[login]["checkedAt"],
    )
    return new + known[:max_refresh]


def parse_repository(r: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "name": r["name"],
        "description": r["description"],
        "stars": r["stargazerCount"],
        "pushedAt": r["pushedAt"],
        "createdAt": r["createdAt"],
        "language": (r["primaryLanguage"] or {}).get("name"),
        "archived": r["isArchived"],
    }


def parse_manifest(text: Optional[str]) -> Optional[Dict[str, str]]:
    """The manifest of an Obsidian plugin; themes and browser extensions lack one of the two keys."""
    try:
        manifest = json.loads((text or "").lstrip("\ufeff"))
    except ValueError:
        return None
    if not isinstance(manifest, dict):
        return None
    if not all(isinstance(manifest.get(key), str) and manifest[key] for key in ("id", "minAppVersion")):
        return None
    found = {}
    for key, limit in {"id": 100, "name": 100, "version": 40, "description": 500}.items():
        value = manifest.get(key)
        found[key] = value.strip()[:limit] if isinstance(value, str) else ""
    return {**found, "name": found["name"] or found["id"]}


class FileUnavailable(Exception):
    """GitHub didn't say whether the file exists."""


def fetch_file(session: requests.Session, repo: str, path: str) -> Optional[str]:
    """A file on a repository's default branch, or None when there is none."""
    for attempt in range(3):
        try:
            response = session.get(f"{RAW_URL}/{repo}/HEAD/{path}", timeout=20)
        except requests.RequestException:
            continue
        if response.status_code == 404:
            return None
        if response.ok:
            return response.text
        time.sleep(2**attempt)
    raise FileUnavailable(f"{repo}/{path}")


def find_unlisted(
    account: Dict[str, Any],
    known_repos: Set[str],
    known_ids: Set[str],
    read_all: Callable[[List[str]], List[Optional[str]]],
) -> Dict[str, Dict[str, str]]:
    """Manifests by "owner/repository", for plugins that Obsidian's list has never held."""
    repos = [
        f"{account['login']}/{repo['name']}"
        for repo in account["all"]["nodes"]
        if repo and not repo["isTemplate"] and not SAMPLE_PATTERN.search(repo["name"])
    ]
    repos = [repo for repo in repos if repo.lower() not in known_repos]
    manifests = zip(repos, map(parse_manifest, read_all(repos)))
    return {
        repo: manifest
        for repo, manifest in manifests
        if manifest
        # The same id is a copy, or the listed plugin in a second repository
        and manifest["id"] not in known_ids
        and not any(SAMPLE_PATTERN.search(manifest[key]) for key in ("id", "name"))
    }


def parse_unlisted(
    repo: Dict[str, Any], manifest: Dict[str, str], readme: str, has_beta_manifest: bool
) -> Dict[str, Any]:
    release = next(iter(repo["releases"]["nodes"]), None) or {}
    return {
        **parse_repository(repo),
        "manifest": manifest,
        "releases": repo["releases"]["totalCount"],
        "latestRelease": release.get("tagName"),
        "latestReleaseAt": release.get("publishedAt"),
        # What the repository says about itself. The README's text is not kept.
        "readmeLength": len(readme),
        "mentionsBrat": bool(re.search(r"\bBRAT\b", readme)),
        "beta": bool(
            has_beta_manifest
            or release.get("isPrerelease")
            or "beta" in manifest["version"].lower()
            or re.search(r"\b(in|public|open|early|a|currently) beta\b", readme, re.I)
        ),
    }


def parse_account(account: Dict[str, Any], checked_at: str) -> Dict[str, Any]:
    repositories = {
        r["name"]: parse_repository(r)
        for r in account["popular"]["nodes"] + account["recent"]["nodes"]
        if r
    }
    return {
        "login": account["login"],
        "type": account["__typename"],
        "checkedAt": checked_at,
        "status": "ok",
        "publicRepos": account["popular"]["totalCount"],
        "repos": list(repositories.values()),
    }


def fetch_batch(
    client: GraphQLClient,
    batch: List[str],
    checked_at: str,
    known_repos: Set[str],
    known_ids: Set[str],
    read_all: Callable[[List[str]], List[Optional[str]]],
    manifests: Dict[str, Dict[str, str]],
) -> Tuple[Dict[str, Any], List[str]]:
    """Return (records by login, logins that failed and keep their old record).

    Unlisted plugins are added to `manifests` by "owner/repository".
    """
    lookups = "\n".join(
        f"a{i}: repositoryOwner(login: {json.dumps(login)}) {{ ...AccountFields }}"
        for i, login in enumerate(batch)
    )
    query = "query { rateLimit { cost remaining } " + lookups + " }" + ACCOUNT_FIELDS
    try:
        body = client.query(query, {})
    except BatchTooLarge as error:
        if len(batch) == 1:
            print(f"Skipping {batch[0]}: {error}")
            return {}, batch
        middle = len(batch) // 2
        records, failed = fetch_batch(
            client, batch[:middle], checked_at, known_repos, known_ids, read_all, manifests
        )
        try:
            more, more_failed = fetch_batch(
                client, batch[middle:], checked_at, known_repos, known_ids, read_all, manifests
            )
        except BudgetExhausted:
            client.remaining = 0
            return records, failed
        return {**records, **more}, failed + more_failed

    broken = {(e.get("path") or [None])[0] for e in body.get("errors") or []}
    records: Dict[str, Any] = {}
    failed: List[str] = []
    for i, login in enumerate(batch):
        account = body["data"].get(f"a{i}")
        if f"a{i}" in broken:
            failed.append(login)
        elif account:
            try:
                manifests.update(find_unlisted(account, known_repos, known_ids, read_all))
            except FileUnavailable as error:
                print(f"Skipping {login}: {error}")
                failed.append(login)
                continue
            records[login] = parse_account(account, checked_at)
        else:
            # GitHub answers null, without an error, for an account that is gone
            records[login] = {"login": login, "checkedAt": checked_at, "status": "not_found"}
    return records, failed


def fetch_unlisted(
    client: GraphQLClient,
    batch: List[str],
    manifests: Dict[str, Dict[str, str]],
    read: Callable[[str, str], Optional[str]],
) -> Dict[str, Dict[str, Any]]:
    """Details by "owner/repository"; one that GitHub can't answer for is left out."""
    lookups = "\n".join(
        f"r{i}: repository(owner: {json.dumps(owner)}, name: {json.dumps(name)}) {{ ...UnlistedFields }}"
        for i, (owner, name) in enumerate(repo.split("/") for repo in batch)
    )
    query = "query { rateLimit { cost remaining } " + lookups + " }" + UNLISTED_FIELDS
    try:
        body = client.query(query, {})
    except BatchTooLarge as error:
        if len(batch) == 1:
            print(f"Skipping {batch[0]}: {error}")
            return {}
        middle = len(batch) // 2
        return {
            **fetch_unlisted(client, batch[:middle], manifests, read),
            **fetch_unlisted(client, batch[middle:], manifests, read),
        }

    def details(i: int) -> Optional[Dict[str, Any]]:
        repo = body["data"].get(f"r{i}")
        if not repo:
            return None
        try:
            readme = read(batch[i], "README.md") or read(batch[i], "readme.md") or ""
            has_beta_manifest = read(batch[i], "manifest-beta.json") is not None
        except FileUnavailable as error:
            print(f"Skipping {error}")
            return None
        return parse_unlisted(repo, manifests[batch[i]], readme, has_beta_manifest)

    with ThreadPoolExecutor(READERS) as pool:
        found = list(pool.map(details, range(len(batch))))
    return {repo: record for repo, record in zip(batch, found) if record}


def fetch_people(session: requests.Session, path: str) -> Tuple[Optional[List[Dict[str, Any]]], int]:
    """The first 100 people at a REST address (None when it failed) and the requests left."""
    try:
        response = session.get(f"{REST_URL}/{path}", params={"per_page": 100}, timeout=30)
    except requests.RequestException as error:
        print(f"Request failed: {error}")
        return None, 1_000_000
    left = int(response.headers.get("X-RateLimit-Remaining", 0))
    # 204 is an empty repository, 404 one that is gone, 403 with requests left a history too large to list
    if response.status_code in (204, 404) or (response.status_code == 403 and left):
        return [], left
    if not response.ok:
        print(f"HTTP {response.status_code} for {path}")
        return None, left
    return response.json(), left


def collect_links(
    token: str,
    targets: Dict[str, str],
    links: Dict[str, Any],
    owners: Set[str],
    max_requests: int,
    reserve: int,
    deadline: float,
    checked_at: str,
) -> Dict[str, Any]:
    """People per target, new targets first and then those checked longest ago."""
    session = requests.Session()
    session.headers["Authorization"] = f"Bearer {token}"
    todo = [key for key in targets if key not in links]
    todo += sorted((key for key in targets if key in links), key=lambda key: links[key]["checkedAt"])
    todo = todo[:max_requests]
    collected: Dict[str, Any] = {}
    left = None
    with ThreadPoolExecutor(ASKERS) as pool:
        for start in range(0, len(todo), 60):
            if time.monotonic() >= deadline or (left is not None and left <= reserve):
                break
            keys = todo[start : start + 60]
            answers = list(pool.map(lambda key: fetch_people(session, targets[key]), keys))
            left = min(remaining for _, remaining in answers)
            for key, (people, _) in zip(keys, answers):
                if people is None:
                    continue
                kept = [p for p in people if (p.get("login") or "").lower() in owners]
                collected[key] = {
                    "checkedAt": checked_at,
                    "people": [p["login"] for p in kept]
                    if key.startswith("@")
                    else {p["login"]: p["contributions"] for p in kept},
                }
    print(f"Collected people for {len(collected)} of {len(targets)}, {left} REST requests left")
    return collected


@click.command()
@click.option("--token", envvar=["OBSERVATORY_GITHUB_TOKEN", "GITHUB_TOKEN"], help="GitHub token")
@click.option("--max-refresh", default=500, help="Known accounts to refresh per run")
@click.option("--max-age-days", default=3, help="Leave records younger than this alone")
@click.option("--batch-size", default=20, help="Accounts per GraphQL query")
@click.option("--reserve", default=100, help="Stop when this many API points are left")
@click.option("--max-minutes", default=10, help="Stop asking for accounts after this many minutes")
@click.option("--max-links", default=3000, help="Repositories and organizations to ask people for")
@click.option("--link-reserve", default=1000, help="Stop asking for people when this many REST requests are left")
@click.option("--max-link-minutes", default=4, help="Stop asking for people after this many minutes")
@click.option("--limit", default=0, help="Only collect this many accounts")
@click.option("--output", type=click.Path(path_type=Path), default=OUTPUT_PATH)
def main(
    token: str,
    max_refresh: int,
    max_age_days: int,
    batch_size: int,
    reserve: int,
    max_minutes: int,
    max_links: int,
    link_reserve: int,
    max_link_minutes: int,
    limit: int,
    output: Path,
) -> None:
    """Collect the accounts behind Obsidian plugins and who works on them."""
    if not token:
        raise click.ClickException("GitHub token required: set GITHUB_TOKEN")

    departed = json.loads(DEPARTED_PATH.read_text())["plugins"]
    repos = plugin_repos(latest_json(METADATA_DIR), departed)
    downloads = {k: v.get("downloads", 0) for k, v in latest_json(DOWNLOADS_DIR).items()}
    removed = set(json.loads(REMOVED_PATH.read_text()))
    makers = [login for login in find_makers(repos, downloads) if login not in removed]
    known_repos = {repo.lower() for repo in repos.values()}
    links_path = output.with_name(LINKS_NAME)
    records, links = without_removed(
        json.loads(output.read_text()) if output.exists() else {},
        json.loads(links_path.read_text()) if links_path.exists() else {},
        repos,
        removed,
    )
    now = datetime.now(timezone.utc)
    checked_at = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    fresh_after = (now - timedelta(days=max_age_days)).strftime("%Y-%m-%dT%H:%M:%SZ")
    todo = select_makers(makers, records, max_refresh, fresh_after)
    if limit:
        todo = todo[:limit]

    client = GraphQLClient(token, reserve)
    # Without the token, which only the API needs
    files = requests.Session()
    files.mount(RAW_URL, requests.adapters.HTTPAdapter(pool_maxsize=READERS))

    def read(repo: str, path: str) -> Optional[str]:
        return fetch_file(files, repo, path)

    def read_manifests(names: List[str]) -> List[Optional[str]]:
        with ThreadPoolExecutor(READERS) as pool:
            return list(pool.map(lambda repo: read(repo, "manifest.json"), names))

    collected: Dict[str, Any] = {}
    failed: List[str] = []
    print(f"{len(makers)} accounts own a plugin, collecting {len(todo)}")
    deadline = time.monotonic() + max_minutes * 60
    for start in range(0, len(todo), batch_size):
        if time.monotonic() >= deadline:
            print(f"Stopping after {max_minutes} minutes; the next run continues from here.")
            break
        manifests: Dict[str, Dict[str, str]] = {}
        try:
            batch, batch_failed = fetch_batch(
                client,
                todo[start : start + batch_size],
                checked_at,
                known_repos,
                set(repos),
                read_manifests,
                manifests,
            )
            names = sorted(manifests)
            unlisted: Dict[str, Dict[str, Any]] = {}
            for first in range(0, len(names), 40):
                unlisted.update(fetch_unlisted(client, names[first : first + 40], manifests, read))
        except BudgetExhausted as reason:
            print(f"Stopping early ({reason}); the next run continues from here.")
            break
        for record in batch.values():
            if record["status"] == "ok":
                record["unlisted"] = [
                    details
                    for repo, details in unlisted.items()
                    if repo.split("/")[0] == record["login"]
                ]
        collected.update(batch)
        failed.extend(batch_failed)

    print(
        f"Collected {len(collected)} of {len(todo)} accounts ({len(failed)} failed), "
        f"{sum(len(r.get('unlisted', [])) for r in collected.values())} unlisted plugins, "
        f"{client.points_used} API points used, {client.remaining} left"
    )
    if collected:
        records = {**records, **collected}
        save(records, output)

    # Members of organizations, then the people with commits in each plugin, most downloaded first
    targets = {
        f"@{login}": f"orgs/{login}/public_members"
        for login in makers
        if records.get(login, {}).get("type") == "Organization"
    }
    for plugin_id in sorted(repos, key=lambda id: (-downloads.get(id, 0), id)):
        if repos[plugin_id].split("/")[0].lower() not in removed:
            targets[plugin_id] = f"repos/{repos[plugin_id]}/contributors"
    people = collect_links(
        token,
        targets,
        links,
        set(makers),
        max_links,
        link_reserve,
        time.monotonic() + max_link_minutes * 60,
        checked_at,
    )
    if people:
        save({**links, **people}, links_path)
    if todo and not collected and not people:
        raise click.ClickException("Nothing was collected")


if __name__ == "__main__":
    main()
