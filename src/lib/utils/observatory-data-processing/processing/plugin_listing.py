"""What Obsidian's plugin list says about a plugin, as the site stores it."""

import json
import re
from pathlib import Path

# The plugins that Observatory leaves out. docs/blocked-plugins.md explains them, and
# blocked-plugins.ts does the same for the other scripts.
BLOCKED = json.loads((Path(__file__).resolve().parents[3] / 'data/blocked-plugins.json').read_text())

# Obsidian adds this to the descriptions of most plugins: at the start until June 2026, at the
# end since. The author didn't write it, so it stays off the site.
REVIEW_NOTICE = re.compile(
    r'^This plugin has not been manually reviewed by Obsidian staff\.\s*'
    r'|\s*(?:- )?This plugin has not been manually reviewed by Obsidian staff\.$'
)


def describe(plugin):
    """The description that every page and data file shows. Change it here to change it everywhere."""
    return REVIEW_NOTICE.sub('', (plugin.get('description') or '').strip(), count=1)


def is_blocked(plugin_id, repo):
    """Whether the block list names the plugin, or its repository starts as one named there does."""
    return plugin_id in BLOCKED['plugins'] or (repo or '').lower().startswith(tuple(BLOCKED['repos']))


def listing_fields(plugin):
    """The fields that always match Obsidian's newest list."""
    return {'name': plugin.get('name'), 'description': describe(plugin)}


def owner_of(repo):
    """The GitHub account that a repository belongs to."""
    return (repo or '').split('/')[0].lower()


def owner_fields(plugin, known):
    """Repository and author, given Obsidian's entry and what we stored for the plugin before.

    In May 2026 the list replaced most authors' names with their GitHub handles and put
    repositories in lowercase, so what we already have is better. It stops being true when the
    plugin moves to another account, and then we keep the author as earlierAuthor.
    """
    author, repo = plugin.get('author'), plugin.get('repo')
    known_author, known_repo = known.get('author'), known.get('repo')
    if not known_author or not known_repo:
        return {'author': known_author or author, 'repo': repo}
    if not repo or repo.lower() == known_repo.lower():
        return {}
    if owner_of(repo) == owner_of(known_repo):
        # Renamed, so keep the account's own capitals
        return {'repo': f"{known_repo.split('/')[0]}/{repo.split('/', 1)[1]}"}
    return {'author': author, 'repo': repo, 'earlierAuthor': known_author}
