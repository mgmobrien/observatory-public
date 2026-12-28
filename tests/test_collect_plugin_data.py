"""Run with: python -m unittest discover -s tests -p 'test_*.py'"""

import json
import logging
import sys
import tempfile
import threading
import unittest
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/lib/utils/observatory-data-processing/collection"))

import collect_plugin_data as c  # noqa: E402

STATS = "community-plugin-stats.json"
DAYS = {"sha25": "2026-12-25", "sha26": "2026-12-26", "sha27": "2026-12-27"}


class NewestDay(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name) / "obsidian-plugins-downloads"
        self.folder.mkdir()
        (self.folder / "downloads-2026-12-25.json").write_text('{"kept": {"downloads": 1}}')
        logger = logging.getLogger("test")
        logger.setLevel(logging.CRITICAL)
        for name, value in {"RAW_DATA_DIR": directory.name, "logger": logger}.items():
            patch = mock.patch.object(c, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def collect(self, refused=lambda path, sha: False, path=STATS, kind="downloads"):
        """Collects from a server that answers 503 to what `refused` says"""
        self.asked = []
        asked = self.asked

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                address = urlsplit(self.path)
                sha = next((sha for sha in DAYS if sha in self.path), None)
                asked.append((address.path.split("/")[1], sha))
                if refused(address.path, sha):
                    status, body = 503, b"Backend.max_conn reached"
                elif address.path == "/api/commits":
                    commits = [
                        {
                            "sha": sha,
                            "commit": {
                                "committer": {"date": f"{day}T20:00:00Z"},
                                "author": {"name": "Obsidian Bot"},
                                "message": "chore: Update plugin stats",
                            },
                        }
                        for sha, day in DAYS.items()
                    ]
                    status, body = 200, json.dumps(commits).encode()
                else:
                    content = [{"id": sha}] if kind == "metadata" else {sha: {"downloads": 2}}
                    status, body = 200, json.dumps(content).encode()
                self.send_response(status)
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *args):
                pass

        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        address = f"http://127.0.0.1:{server.server_port}"
        stats = c.CollectionStats()
        with mock.patch.multiple(
            c, REPO_API=f"{address}/api", REPO_FILES=f"{address}/files", session=c.build_session(0)
        ):
            c.process_file({}, path, kind, stats, datetime(2026, 12, 1), datetime(2026, 12, 28))
        return stats

    def saved(self):
        return {p.stem[-10:]: list(json.loads(p.read_text())) for p in self.folder.iterdir()}

    def test_asks_only_for_days_that_are_not_saved(self):
        stats = self.collect()
        self.assertEqual(self.saved(), {"2026-12-25": ["kept"], "2026-12-26": ["sha26"], "2026-12-27": ["sha27"]})
        self.assertNotIn(("files", "sha25"), self.asked)
        self.assertEqual(stats.missing, [])

    def test_replaces_a_day_that_was_saved_before_it_was_over(self):
        (self.folder / "downloads-2026-12-26.json").write_text('{"early": {"downloads": 1}}')
        self.collect()
        self.assertEqual(self.saved()["2026-12-26"], ["sha26"])

    def test_keeps_a_plugin_that_left_the_list_on_the_same_day(self):
        lists = self.folder.parent / "obsidian-plugins-metadata"
        lists.mkdir()
        file = lists / "metadata-2026-12-27.json"
        file.write_text('[{"id": "gone"}, {"id": "sha27"}]')
        for _ in range(2):
            self.collect(path="community-plugins.json", kind="metadata")
            self.assertEqual([p["id"] for p in json.loads(file.read_text())], ["sha27", "gone"])

    def test_keeps_the_saved_copy_when_the_day_is_refused(self):
        (self.folder / "downloads-2026-12-27.json").write_text('{"early": {"downloads": 1}}')
        stats = self.collect(lambda path, sha: sha == "sha27")
        self.assertEqual(self.saved()["2026-12-27"], ["early"])
        self.assertEqual(stats.missing, [])

    def test_asks_the_api_when_the_file_server_is_busy(self):
        stats = self.collect(lambda path, sha: path.startswith("/files"))
        self.assertEqual(self.saved()["2026-12-27"], ["sha27"])
        self.assertEqual(self.asked.count(("files", "sha27")), 4)
        self.assertEqual(stats.missing, [])

    def test_says_when_the_newest_day_is_missing(self):
        stats = self.collect(lambda path, sha: sha == "sha27")
        self.assertEqual(stats.missing, ["downloads of 2026-12-27"])
        # The others are still saved
        self.assertEqual(self.saved()["2026-12-26"], ["sha26"])

    def test_goes_on_without_an_older_day(self):
        self.assertEqual(self.collect(lambda path, sha: sha == "sha26").missing, [])
        self.assertNotIn("2026-12-26", self.saved())

    def test_stops_when_the_list_of_days_is_refused(self):
        with self.assertRaises(c.CommitFetchError):
            self.collect(lambda path, sha: path == "/api/commits")


if __name__ == "__main__":
    unittest.main()
