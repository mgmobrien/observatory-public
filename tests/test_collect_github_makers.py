"""Run with: python -m unittest discover -s tests -p 'test_collect_github_makers.py'"""

import json
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/lib/utils/observatory-data-processing/collection"))

import collect_github_makers as c  # noqa: E402

NOW = "2026-12-24T00:00:00Z"


def repository(name, stars=1):
    return {
        "name": name,
        "description": None,
        "stargazerCount": stars,
        "pushedAt": NOW,
        "createdAt": NOW,
        "isArchived": False,
        "primaryLanguage": None,
    }


def named(*names):
    return {"nodes": [{"name": name, "isTemplate": False} for name in names]}


def read_all(repos):
    """Every repository holds a plugin whose id is the repository's name"""
    names = [repo.split("/")[1] for repo in repos]
    return [json.dumps({"id": name.lower(), "name": name, "minAppVersion": "1.0.0"}) for name in names]


class MakersTest(unittest.TestCase):
    def test_counts_departed_plugins_and_ignores_case(self):
        listed = [{"id": "a", "repo": "Ada/a"}, {"id": "x", "repo": "solo/x"}, {"id": "n", "repo": ""}]
        departed = {"b": {"repo": "ada/b"}, "x": {"repo": "ada/x"}}
        repos = c.plugin_repos(listed, departed)
        self.assertEqual(repos, {"a": "Ada/a", "b": "ada/b", "x": "solo/x"})
        self.assertEqual(c.find_makers(repos, {"a": 1, "x": 5}), ["solo", "ada"])

    def test_new_accounts_come_before_the_oldest_records(self):
        records = {
            "old": {"checkedAt": "2026-12-02", "status": "not_found"},
            "older": {"checkedAt": "2026-12-01", "status": "ok", "unlisted": []},
            "fresh": {"checkedAt": "2026-12-24", "status": "ok", "unlisted": []},
            "incomplete": {"checkedAt": "2026-12-24", "status": "ok"},
        }
        chosen = c.select_makers(["fresh", "old", "older", "incomplete", "new"], records, 1, "2026-12-20")
        self.assertEqual(chosen, ["incomplete", "new", "older"])

    def test_merges_lists_and_marks_missing_accounts(self):
        account = {
            "__typename": "User",
            "login": "Ada",
            "popular": {"totalCount": 3, "nodes": [repository("one"), repository("two")]},
            "recent": {"nodes": [repository("two"), repository("three")]},
            "all": named("two", "listed", "Obsidian-Sample-Plugin"),
        }
        client = mock.Mock()
        client.query.return_value = {
            "data": {"a0": account, "a1": None, "a2": None},
            "errors": [{"path": ["a2"], "type": "INTERNAL"}],
        }
        manifests = {}
        records, failed = c.fetch_batch(
            client, ["ada", "gone", "broken"], NOW, {"ada/listed"}, set(), read_all, manifests
        )
        self.assertEqual(list(manifests), ["Ada/two"])
        self.assertEqual([r["name"] for r in records["ada"]["repos"]], ["one", "two", "three"])
        self.assertEqual(records["gone"]["status"], "not_found")
        self.assertEqual(failed, ["broken"])

    def test_only_obsidian_plugins_have_both_keys(self):
        self.assertIsNone(c.parse_manifest('{"name": "A theme", "minAppVersion": "1.0.0"}'))
        self.assertIsNone(c.parse_manifest('{"id": "extension", "manifest_version": 3}'))
        self.assertIsNone(c.parse_manifest("[]"))
        self.assertIsNone(c.parse_manifest("not json"))
        self.assertEqual(c.parse_manifest('{"id": "a", "minAppVersion": "1"}')["name"], "a")

    def test_a_copy_of_a_listed_plugin_is_not_unlisted(self):
        account = {"login": "ada", "all": named("dataview", "new")}
        self.assertEqual(list(c.find_unlisted(account, set(), {"dataview"}, read_all)), ["ada/new"])

    def test_a_file_that_cannot_be_read_does_not_count_as_missing(self):
        def unavailable(repos):
            raise c.FileUnavailable("ada/new")

        account = {
            "__typename": "User",
            "login": "ada",
            "popular": {"totalCount": 0, "nodes": []},
            "recent": {"nodes": []},
            "all": named("new"),
        }
        client = mock.Mock()
        client.query.return_value = {"data": {"a0": account}}
        records, failed = c.fetch_batch(client, ["ada"], NOW, set(), set(), unavailable, {})
        self.assertEqual((records, failed), ({}, ["ada"]))

    def test_beta_comes_from_what_the_repository_says(self):
        manifest = {"id": "a", "name": "A", "version": "0.1.0", "description": ""}
        repo = {
            **repository("a"),
            "releases": {"totalCount": 0, "nodes": []},
        }
        found = c.parse_unlisted(repo, manifest, "Not a betaine. Install it with BRAT.", False)
        self.assertEqual((found["beta"], found["mentionsBrat"]), (False, True))
        self.assertTrue(c.parse_unlisted(repo, manifest, "This plugin is in beta.", False)["beta"])
        self.assertTrue(c.parse_unlisted(repo, manifest, "", True)["beta"])

    def test_keeps_only_people_who_own_a_plugin(self):
        people = [{"login": "Ada", "contributions": 9}, {"login": "visitor", "contributions": 50}]
        with mock.patch.object(c, "fetch_people", return_value=(people, 900)):
            links = c.collect_links(
                "t", {"@org": "", "plugin": ""}, {}, {"ada"}, 10, 100, float("inf"), NOW
            )
        self.assertEqual(links["@org"]["people"], ["Ada"])
        self.assertEqual(links["plugin"]["people"], {"Ada": 9})

    def test_people_who_asked_to_be_removed_are_dropped_from_what_was_saved(self):
        records, links = c.without_removed(
            {"ada": {}, "bob": {}},
            {
                "@ada": {"people": ["Cy"]},
                "@group": {"people": ["Ada", "Bob"]},
                "hers": {"people": {"Bob": 9}},
                "his": {"people": {"Ada": 9, "Cy": 4}},
            },
            {"hers": "Ada/hers", "his": "bob/his"},
            {"ada"},
        )
        self.assertEqual(records, {"bob": {}})
        self.assertEqual(
            links, {"@group": {"people": ["Bob"]}, "his": {"people": {"Cy": 4}}}
        )


if __name__ == "__main__":
    unittest.main()
