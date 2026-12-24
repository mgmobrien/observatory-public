import sys
import unittest
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1] / "src/lib/utils/observatory-data-processing/collection"),
)
import collect_plugin_pairs as pairs


class MissingPairs(unittest.TestCase):
    def test_goes_by_how_common_plugins_are_and_skips_counted_pairs(self):
        data = {"alone": {"a": 9, "b": 5, "c": 2}, "together": {"a|b": 3}}
        self.assertEqual(pairs.missing_pairs(data), ["a|c", "b|c"])


if __name__ == "__main__":
    unittest.main()
