"""Run with: python -m unittest discover tests"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).parents[1] / 'src/lib/utils/observatory-data-processing/processing'),
)

from download_metrics import latest_download_metrics  # noqa: E402


class LatestDownloadMetricsTest(unittest.TestCase):
    def metrics(self, days):
        with tempfile.TemporaryDirectory() as directory:
            files = []
            for date, totals in sorted(days.items()):
                path = Path(directory) / f'downloads-{date}.json'
                path.write_text(json.dumps({p: {'downloads': n} for p, n in totals.items()}))
                files.append(path)
            result = latest_download_metrics(files, ['plugin'])['plugin']
            return result['totalDownloads'], result['dailyDownloads']

    def test_consecutive_days(self):
        self.assertEqual(self.metrics({'2026-01-01': {'plugin': 500}, '2026-01-02': {'plugin': 540}}), (540, 40))

    def test_return_after_gap_averages_growth(self):
        days = {'2026-01-01': {'plugin': 245293}, '2026-01-02': {}, '2026-01-03': {}, '2026-01-04': {'plugin': 246339}}
        self.assertEqual(self.metrics(days), (246339, 349))

    def test_missing_today_keeps_last_total(self):
        self.assertEqual(self.metrics({'2026-01-01': {'plugin': 500}, '2026-01-02': {}}), (500, 0))

    def test_first_total_is_a_baseline(self):
        self.assertEqual(self.metrics({'2026-01-01': {}, '2026-01-02': {'plugin': 9000}}), (9000, 0))


if __name__ == '__main__':
    unittest.main()
