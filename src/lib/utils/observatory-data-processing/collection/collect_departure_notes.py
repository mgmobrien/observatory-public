"""Collect what Obsidian's reviewers wrote to makers about removing their plugins.

Obsidian's own removal list has had no new entries since April 2026. Its reviewers now open an
issue in the maker's repository instead. This finds those issues through GitHub's search and
adds them to observatory-derived/departure-notes.json.

Only issues by the people in REVIEWERS count, and every quote is copied word for word. Entries
already in the file are never changed, so a quote that someone picked by hand stays. The file
also holds notices by makers who retired their plugin ("retired"), which are only added by hand.
"""

import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
NOTES_PATH = DATA_DIR / "observatory-derived" / "departure-notes.json"
METADATA_DIR = DATA_DIR / "observatory-raw" / "obsidian-plugins-metadata"
DEPARTED_PATH = Path("static/observatory/departed-plugins.json")

# From https://obsidian.md/help/credits. "staff" is its core team, "reviewer" its community review.
REVIEWERS = {
    "ericaxu": "staff",
    "kepano": "staff",
    "liamcain": "staff",
    "lishid": "staff",
    "sigrunixia": "staff",
    "tgrosinger": "staff",
    "Fevol": "reviewer",
    "mnaoumov": "reviewer",
    "saberzero1": "reviewer",
    "Zachatoo": "reviewer",
}
LOOK_BACK_DAYS = 45

REMOVED = re.compile(
    r"\b(?:we've|we have|i've|i have|has been|have been|was)\s+(?:removed|delisted|deleted)\b", re.I
)
# A bug report can also say that a plugin was removed, from the reporter's own computer
FROM_LIST = re.compile(r"\b(?:store|directory)\b", re.I)
WARNED = re.compile(r"\bit will no longer be listed in the directory\b", re.I)
DASHBOARD = re.compile(r"community\.obsidian\.md/account/plugins/([\w.-]+)")


def sentences(body):
    """The sentences of an issue, without link addresses and emphasis."""
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", body or "")
    text = re.sub(r"(\*\*|__|`)", "", text)
    for line in text.splitlines():
        for sentence in re.split(r"(?<=[.!?])\s+", line.strip()):
            if sentence:
                yield sentence


def read_issue(issue):
    """What an issue says about a removal: its kind and the exact quotes, or None."""
    for sentence in sentences(issue["body"]):
        about_plugin = re.search(r"\bplugin\b", sentence, re.I)
        if about_plugin and REMOVED.search(sentence) and FROM_LIST.search(sentence):
            return "removed", [issue["title"].strip(), sentence]
        if WARNED.search(sentence):
            return "warned", [sentence]
    return None


def note_from(issue, ids_by_repo):
    """A note for the file, or None when the issue isn't about removing a plugin we know."""
    found = read_issue(issue)
    if not found:
        return None
    kind, quotes = found
    repo = "/".join(issue["html_url"].split("/")[3:5]).lower()
    named = DASHBOARD.search(issue["body"] or "")
    plugin = ids_by_repo.get(repo) or (named and named.group(1))
    if not plugin or plugin == "new":
        return None
    return {
        "plugin": plugin,
        "kind": kind,
        "by": REVIEWERS[issue["user"]["login"]],
        "date": issue["created_at"][:10],
        "quotes": quotes,
        "url": issue["html_url"],
    }


def merge(notes, new):
    """Add notes for issues that the file doesn't have yet, in a stable order."""
    known = {note["url"] for note in notes}
    added = [note for note in new if note["url"] not in known]
    return sorted(notes + added, key=lambda note: (note.get("date", "9999"), note["plugin"])), added


def load_ids_by_repo():
    """The plugin of each repository. A listed plugin wins over one that left."""
    ids = {}
    if DEPARTED_PATH.exists():
        departed = json.loads(DEPARTED_PATH.read_text())["plugins"]
        for plugin, entry in sorted(departed.items(), key=lambda item: item[1]["lastListed"]):
            if entry.get("repo"):
                ids[entry["repo"].lower()] = plugin
    newest = max(METADATA_DIR.glob("metadata-*.json"))
    for entry in json.loads(newest.read_text()):
        if entry.get("repo"):
            ids[entry["repo"].lower()] = entry["id"]
    return ids


def search(login, since, token):
    issues, page = [], 1
    while page <= 10:
        query = urllib.parse.urlencode(
            {"q": f"is:issue author:{login} created:>={since}", "per_page": 100, "page": page}
        )
        request = urllib.request.Request(
            f"https://api.github.com/search/issues?{query}",
            headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"},
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.load(response)
        issues += result["items"]
        time.sleep(2.5)  # GitHub allows 30 searches a minute
        if len(result["items"]) < 100:
            break
        page += 1
    return issues


def main():
    since = sys.argv[1] if len(sys.argv) > 1 else str(date.today() - timedelta(LOOK_BACK_DAYS))
    ids_by_repo = load_ids_by_repo()
    notes = json.loads(NOTES_PATH.read_text())
    found, failed = [], []
    for login in REVIEWERS:
        try:
            issues = search(login, since, os.environ["GITHUB_TOKEN"])
        except OSError as error:
            # One renamed or hidden account must not hide what the others wrote
            failed.append(f"{login}: {error}")
            continue
        for issue in issues:
            note = note_from(issue, ids_by_repo)
            if note:
                found.append(note)
            elif (read_issue(issue) or [None])[0] == "removed":
                print(f"About a removal, but of no plugin we know: {issue['html_url']}")

    notes, added = merge(notes, found)
    NOTES_PATH.write_text(json.dumps(notes, indent="\t", ensure_ascii=False) + "\n")
    print(f"Departure notes: {len(notes)}, {len(added)} new")
    for note in added:
        print(f"  {note['plugin']} ({note['kind']}): {note['url']}")
    if failed:
        sys.exit("Couldn't search for " + "; ".join(failed))


if __name__ == "__main__":
    main()
