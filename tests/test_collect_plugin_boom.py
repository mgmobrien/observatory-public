import json
import sys
import tempfile
import unittest
from unittest import mock
from datetime import date
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1] / "src/lib/utils/observatory-data-processing/collection"),
)
import collect_plugin_boom as boom


class Months(unittest.TestCase):
    def test_stops_before_the_month_that_is_still_going(self):
        self.assertEqual(boom.finished_months(date(2025, 10, 31)), ["2025-08", "2025-09"])
        self.assertEqual(boom.finished_months(date(2026, 1, 4), "2025-11"), ["2025-11", "2025-12"])

    def test_waits_until_the_last_days_are_counted(self):
        self.assertEqual(boom.finished_months(date(2026, 1, 3), "2025-11"), ["2025-11"])

    def test_knows_the_last_day(self):
        self.assertEqual(boom.days_of("2028-02"), ("2028-02-01", "2028-02-29"))


class Saving(unittest.TestCase):
    def test_an_interrupted_save_keeps_the_old_file(self):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / "boom.json"
            boom.save({"month": 1}, file)
            with mock.patch.object(boom.os, "replace", side_effect=KeyboardInterrupt):
                with self.assertRaises(KeyboardInterrupt):
                    boom.save({"month": 2}, file)
            self.assertEqual(json.loads(file.read_text()), {"month": 1})


if __name__ == "__main__":
    unittest.main()
