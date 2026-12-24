"""Run with: python -m unittest discover -s tests -p 'test_*.py'"""

import json
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src/lib/utils/observatory-data-processing/collection"))

import collect_theme_data as c  # noqa: E402

DAY_1 = datetime(2026, 12, 23, 20, 0, tzinfo=timezone.utc)
DAY_2 = datetime(2026, 12, 24, 20, 0, tzinfo=timezone.utc)


def theme_list(count):
    return [{"name": f"T{i}", "author": "a", "repo": f"a/t{i}"} for i in range(count)]


def stats(count, downloads=5):
    return {f"T{i}": {"id": f"T{i}", "download": downloads} for i in range(count)}


class CollectTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.out = Path(directory.name)

    def run_collect(self, now, themes, downloads):
        answers = {c.LIST_URL: themes, c.DOWNLOADS_URL: downloads}

        def fetch(url):
            if isinstance(answers[url], Exception):
                raise answers[url]
            return answers[url]

        with mock.patch.object(c, "fetch_json", side_effect=fetch), mock.patch("builtins.print"):
            return c.collect(self.out, now)

    def saved(self, kind, date):
        path = self.out / f"obsidian-themes-{kind}" / f"{kind}-{date}.json"
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None

    def test_saves_both_files(self):
        self.assertEqual(self.run_collect(DAY_1, theme_list(3), stats(2)), [])
        self.assertEqual(self.saved("metadata", "2026-12-23"), theme_list(3))
        downloads = self.saved("downloads", "2026-12-23")
        self.assertEqual(downloads["fetched_at"], "2026-12-23T20:00:00Z")
        # T2 is listed but has no published count: it stays absent, not zero.
        self.assertEqual(downloads["downloads"], {"T0": 5, "T1": 5})

    def test_failed_downloads_leave_a_gap_and_the_next_run_fills_it(self):
        problems = self.run_collect(DAY_1, theme_list(3), c.BadData("down"))
        self.assertEqual(problems, ["down"])
        self.assertIsNotNone(self.saved("metadata", "2026-12-23"))
        self.assertIsNone(self.saved("downloads", "2026-12-23"))
        self.assertEqual(self.run_collect(DAY_1, theme_list(3), stats(3)), [])
        self.assertIsNotNone(self.saved("downloads", "2026-12-23"))

    def test_first_save_of_the_day_is_kept(self):
        self.run_collect(DAY_1, theme_list(3), stats(3, downloads=5))
        self.run_collect(DAY_1, theme_list(3), stats(3, downloads=9))
        self.assertEqual(self.saved("downloads", "2026-12-23")["downloads"]["T0"], 5)

    def test_rejects_a_response_much_smaller_than_the_previous_day(self):
        self.run_collect(DAY_1, theme_list(10), stats(10))
        self.assertEqual(len(self.run_collect(DAY_2, theme_list(7), stats(7))), 2)
        self.assertIsNone(self.saved("metadata", "2026-12-24"))
        self.assertIsNone(self.saved("downloads", "2026-12-24"))

    def test_rejects_malformed_responses(self):
        for bad in ({}, [], {"T0": {"id": "T0"}}, {"T0": {"download": None}}, {"T0": {"download": "5"}}):
            with self.subTest(bad), self.assertRaises(c.BadData):
                c.parse_downloads(bad)
        for bad in ({}, [], [{"name": "T0"}]):
            with self.subTest(bad), self.assertRaises(c.BadData):
                c.parse_list(bad)

    def test_date_is_the_pacific_day(self):
        self.assertEqual(c.now_date(datetime(2026, 12, 24, 7, 59, tzinfo=timezone.utc)), "2026-12-23")
        self.assertEqual(c.now_date(datetime(2026, 12, 24, 8, 0, tzinfo=timezone.utc)), "2026-12-24")


if __name__ == "__main__":
    unittest.main()
