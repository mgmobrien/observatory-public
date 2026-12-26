import sys
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).resolve().parents[1] / "src/lib/utils/observatory-data-processing/collection"),
)
import collect_vault_use as use


def item(number, text='"tasks"'):
    return {"repository": {"id": number, "full_name": f"a/{number}"}, "text_matches": [{"fragment": text}]}


class FindVaults(unittest.TestCase):
    def test_divides_a_search_with_too_many_results(self):
        asked = []

        def search(kind, query, page=1):
            asked.append(query.split("size:")[1])
            low, high = map(int, asked[-1].split(".."))
            return {"total_count": 2000 if high - low > 1200 else 1, "items": [item(low)]}

        self.assertEqual(use.find_vaults(search=search, high=2000), {0: "a/0", 1001: "a/1001"})
        self.assertEqual(asked, ["0..2000", "0..1000", "1001..2000"])

    def test_counts_only_lists_with_the_exact_id(self):
        search = lambda *_: {"total_count": 2, "items": [item(1), item(2, '"my-tasks"')]}
        self.assertEqual(use.find_vaults("tasks", search=search), {1: "a/1"})


class LastChanges(unittest.TestCase):
    def test_leaves_out_a_vault_that_github_refuses(self):
        def search(kind, query, seconds):
            if "a/gone" in query:
                return None
            return {"items": [{"id": 7, "pushed_at": "2026-12-01T10:00:00Z"}]}

        self.assertEqual(use.last_changes(["a/7", "a/gone"], search), {7: date(2026, 12, 1)})


class CountByRange(unittest.TestCase):
    def test_counts_each_vault_in_every_range_it_belongs_to(self):
        changed = {1: date(2026, 12, 1), 2: date(2026, 3, 1), 3: date(2020, 1, 1)}
        self.assertEqual(
            use.count_by_range([1, 2, 3, 4], changed, date(2026, 12, 26)), {"quarter": 1, "year": 2, "all": 3}
        )


if __name__ == "__main__":
    unittest.main()
