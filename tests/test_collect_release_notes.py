"""Run with: python -m unittest discover -s tests -p 'test_collect_release_notes.py'"""

import json
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/lib/utils/observatory-data-processing/collection"))

import collect_release_notes as c  # noqa: E402


def node(tag, day, notes="Fixed it", draft=False):
    return {
        "tagName": tag,
        "name": tag,
        "publishedAt": None if draft else f"2026-12-{day:02}T00:00:00Z",
        "isPrerelease": False,
        "isDraft": draft,
        "description": notes,
    }


def answer(nodes, more=False):
    page = {"hasNextPage": more, "endCursor": "next" if more else None}
    return {"data": {"rateLimit": {}, "r0": {"releases": {"pageInfo": page, "nodes": nodes}}}}


class FakeClient:
    def __init__(self, *answers):
        self.answers = list(answers)
        self.queries = []

    def query(self, query, variables):
        self.queries.append(query)
        result = self.answers.pop(0)
        if isinstance(result, Exception):
            raise result
        return result


PLUGIN = {"id": "a", "repo": "o/a"}


class SecretsTest(unittest.TestCase):
    def test_leaves_out_what_looks_like_a_password(self):
        key = "ghp" + "_" + "a1" * 18
        release = c.parse_release(node("1.0.0", 1, f"Use {key} to test"))
        self.assertEqual(release["notes"], "Use [removed] to test")


class ReleaseNotesTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.output = Path(folder.name)

    def run_collector(self, client, plugins=(PLUGIN,), updated=1, deadline=None):
        return c.collect(
            client,
            list(plugins),
            {p["id"]: updated for p in plugins},
            self.output,
            "now",
            deadline or time.monotonic() + 60,
        )

    def saved(self, plugin_id="a"):
        return json.loads((self.output / f"{plugin_id}.json").read_text())

    def tags(self):
        return [r["tag"] for r in self.saved()["releases"]]

    def test_new_plugin_gets_every_page_without_drafts(self):
        client = FakeClient(
            answer([node("3", 3), node("draft", 0, draft=True)], more=True), answer([node("1", 1)])
        )
        self.run_collector(client)
        self.assertEqual(self.tags(), ["3", "1"])
        self.assertIn('after: "next"', client.queries[1])

    def test_unchanged_plugin_is_not_asked_for_again(self):
        self.run_collector(FakeClient(answer([node("1", 1)])))
        client = FakeClient()
        self.run_collector(client)
        self.assertEqual(client.queries, [])

    def test_update_adds_releases_and_keeps_deleted_ones(self):
        self.run_collector(FakeClient(answer([node("2", 2), node("1", 1)])))
        self.run_collector(
            FakeClient(answer([node("3", 3), node("2", 2, "Edited")], more=True)), updated=2
        )
        self.assertEqual(self.tags(), ["3", "2", "1"])
        self.assertEqual(self.saved()["releases"][1]["notes"], "Edited")

    def test_update_without_overlap_fetches_everything(self):
        self.run_collector(FakeClient(answer([node("1", 1)])))
        client = FakeClient(
            answer([node("9", 9)], more=True), answer([node("9", 9), node("5", 5), node("1", 1)])
        )
        self.run_collector(client, updated=2)
        self.assertEqual(self.tags(), ["9", "5", "1"])

    def test_missing_repository_is_recorded_and_keeps_its_notes(self):
        self.run_collector(FakeClient(answer([node("1", 1)])))
        gone = {
            "data": {"rateLimit": {}, "r0": None},
            "errors": [{"type": "NOT_FOUND", "path": ["r0"]}],
        }
        self.run_collector(FakeClient(gone), updated=2)
        self.assertEqual(self.saved()["status"], "not_found")
        self.assertEqual(self.tags(), ["1"])

    def test_spent_allowance_keeps_what_was_collected(self):
        other = {"id": "b", "repo": "o/b"}
        client = FakeClient(answer([node("1", 1)]), c.BudgetExhausted("spent"))
        counts = self.run_collector(client, plugins=(PLUGIN, other))
        self.assertEqual(counts["added"], 1)
        self.assertEqual(self.tags(), ["1"])
        self.assertFalse((self.output / "b.json").exists())

    def test_too_large_a_page_is_asked_for_in_smaller_pieces(self):
        client = FakeClient(c.BatchTooLarge("504"), answer([node("1", 1)]))
        self.run_collector(client)
        self.assertIn("first: 33", client.queries[1])
        self.assertEqual(self.tags(), ["1"])

    def test_ids_cannot_leave_the_folder(self):
        for bad in ("../x", "a/b", ".hidden", "a\\b", ""):
            self.assertIsNone(c.ID_PATTERN.match(bad), bad)
        self.assertTrue(c.ID_PATTERN.match("obsidian-tasks-plugin"))


class BlockedPlugins(unittest.TestCase):
    def test_are_not_collected_and_lose_their_notes(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            for name in ("dataview", "team-relay-sync"):
                (output / f"{name}.json").write_text("{}")
            plugins = [
                {"id": "dataview", "repo": "blacksmithgu/obsidian-dataview"},
                {"id": "team-relay-sync", "repo": "someone/else"},
            ]
            self.assertEqual([p["id"] for p in c.without_blocked(plugins, output)], ["dataview"])
            self.assertEqual([p.name for p in output.iterdir()], ["dataview.json"])


if __name__ == "__main__":
    unittest.main()
