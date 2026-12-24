"""Run with: python -m unittest discover -s tests -p 'test_collect_github_maintenance.py'"""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/lib/utils/observatory-data-processing/collection"))

import collect_github_maintenance as c  # noqa: E402

NOW = "2026-12-23T00:00:00Z"


def commit(date, name="Ada", login="ada"):
    return {"committedDate": date, "author": {"name": name, "user": login and {"login": login}}}


def release(tag, main, manifest):
    def asset(count):
        return {"nodes": [] if count is None else [{"downloadCount": count}]}

    return {"tagName": tag, "publishedAt": NOW, "main": asset(main), "manifest": asset(manifest)}


def repo(commits=(), release=None):
    return {
        "nameWithOwner": "new/name",
        "isArchived": False,
        "stargazerCount": 1,
        "forkCount": 2,
        "issues": {"totalCount": 3},
        "releases": {"totalCount": 1 if release else 0, "nodes": [release] if release else []},
        "defaultBranchRef": {
            "target": {
                "committedDate": "2026-12-01T00:00:00Z",
                "history": {"totalCount": len(commits), "nodes": list(commits)},
            }
        },
    }


class FakeClient:
    """Answers like GitHub; `answer` maps the query to a body or raises."""

    remaining = 500

    def __init__(self, answer):
        self.answer = answer

    def query(self, query, variables):
        return self.answer(query)


class CollectorTest(unittest.TestCase):
    def test_bots_do_not_count_as_people(self):
        record = c.parse_repo(
            repo([
                commit("2026-12-01T00:00:00Z", "dependabot[bot]", None),
                commit("2026-06-01T00:00:00Z"),
                commit("2026-05-01T00:00:00Z", "No Account", None),
            ]),
            "old/name", NOW,
        )
        self.assertEqual(record["lastHumanCommitAt"], "2026-06-01T00:00:00Z")
        self.assertEqual(record["contributorsPastYear"], 2)
        self.assertEqual(record["commitsPastYear"], 3)

    def test_empty_repository(self):
        empty = repo()
        empty["defaultBranchRef"] = None
        record = c.parse_repo(empty, "a/b", NOW)
        self.assertIsNone(record["lastCommitAt"])
        self.assertIsNone(record["latestReleaseAt"])

    def test_release_downloads_are_kept_per_file(self):
        body = {
            "data": {
                "r0": repo(release=release("1.0.0", 10, 25)),
                "r1": repo(release=release("v2", None, 3)),
                "r2": repo(),
            }
        }
        batch = [{"id": i, "repo": f"o/{i}"} for i in "abc"]
        downloads = {}
        records, _ = c.fetch_batch(FakeClient(lambda q: body), batch, NOW, NOW, downloads)
        self.assertEqual(downloads, {"a": ["1.0.0", 10, 25], "b": ["v2", None, 3]})
        self.assertEqual(sorted(records), ["a", "b", "c"])

    def test_second_run_on_a_day_adds_to_its_file(self):
        directory = Path(tempfile.mkdtemp())

        def run(plugin_id, count):
            body = {"data": {"r0": repo(release=release("1.0.0", count, count))}}
            with mock.patch.object(c, "GraphQLClient") as client, mock.patch.object(
                c, "load_plugins", return_value=[{"id": i, "repo": f"o/{i}"} for i in "ab"]
            ):
                client.return_value.query.return_value = body
                c.main.callback("t", 10, 40, 0, 5, 0, plugin_id, directory / "m.json", directory)

        run("a", 1)
        run("b", 2)
        [saved] = directory.glob("release-downloads-*.json")
        self.assertEqual(json.loads(saved.read_text()), {"a": ["1.0.0", 1, 1], "b": ["1.0.0", 2, 2]})

    def test_new_plugins_first_then_oldest(self):
        plugins = [{"id": i, "repo": f"o/{i}"} for i in "abcd"]
        records = {
            "a": {"listedRepo": "o/a", "checkedAt": "2026-12-20"},
            "b": {"listedRepo": "o/b", "checkedAt": "2026-12-10"},
            "c": {"listedRepo": "o/moved", "checkedAt": "2026-12-22"},
        }
        self.assertEqual([p["id"] for p in c.select_plugins(plugins, records, 3)], ["c", "d", "b"])
        self.assertEqual([p["id"] for p in c.select_plugins(plugins, records, 1)], ["c", "d"])

    def test_missing_repo_is_recorded_but_other_errors_are_not(self):
        body = {
            "data": {"r0": repo(), "r1": None, "r2": None},
            "errors": [
                {"type": "NOT_FOUND", "path": ["r1"]},
                {"type": "SERVICE_UNAVAILABLE", "path": ["r2"]},
            ],
        }
        batch = [{"id": i, "repo": f"o/{i}"} for i in "abc"]
        records, failed = c.fetch_batch(FakeClient(lambda q: body), batch, NOW, NOW, {})
        self.assertEqual(records["a"]["status"], "ok")
        self.assertEqual(records["b"]["status"], "not_found")
        self.assertEqual(failed, ["c"])

    def test_timed_out_batch_is_split(self):
        def answer(query):
            if "r1:" in query:
                raise c.BatchTooLarge("HTTP 502")
            return {"data": {"r0": repo()}}

        batch = [{"id": i, "repo": f"o/{i}"} for i in "abc"]
        records, failed = c.fetch_batch(FakeClient(answer), batch, NOW, NOW, {})
        self.assertEqual(sorted(records), ["a", "b", "c"])
        self.assertEqual(failed, [])

    def test_success_status_with_unreadable_body_is_retried(self):
        def response(content):
            r = c.requests.Response()
            r.status_code = 200
            r._content = content
            return r

        good = b'{"data": {"rateLimit": {"cost": 1, "remaining": 400}}}'
        client = c.GraphQLClient("token", reserve=100)
        with mock.patch.object(c.time, "sleep"), mock.patch.object(client.session, "post") as post:
            post.side_effect = [response(b""), response(good)]
            client.query("{ x }", {})
            self.assertEqual(client.remaining, 400)

            # When it keeps happening, the caller splits the batch
            post.side_effect = lambda *args, **kwargs: response(b"<html>")
            with self.assertRaises(c.BatchTooLarge):
                client.query("{ x }", {})

    def test_stops_at_the_reserve(self):
        client = c.GraphQLClient("token", reserve=100)
        client.remaining = 100
        with mock.patch.object(client.session, "post") as post:
            with self.assertRaises(c.BudgetExhausted):
                client.query("{ x }", {})
            post.assert_not_called()


if __name__ == "__main__":
    unittest.main()
