import sys
import unittest
from pathlib import Path

sys.path.insert(
    0,
    str(Path(__file__).parents[1] / "src/lib/utils/observatory-data-processing/collection"),
)

import collect_departure_notes as notes


def issue(body, title="Title", login="sigrunixia", number=1):
    return {
        "title": title,
        "body": body,
        "user": {"login": login},
        "created_at": "2026-08-11T16:31:59Z",
        "html_url": f"https://github.com/Maker/Plugin/issues/{number}",
    }


IDS = {"maker/plugin": "my-plugin"}


class DepartureNotes(unittest.TestCase):
    def test_removal_is_quoted_word_for_word(self):
        body = "It breaks [our policies](https://x.y).\n\nBecause of [this](https://x.y), we've removed the plugin from the store. Email us."
        note = notes.note_from(issue(body, "Policy Violation"), IDS)
        self.assertEqual(note["plugin"], "my-plugin")
        self.assertEqual(note["kind"], "removed")
        self.assertEqual(
            note["quotes"],
            ["Policy Violation", "Because of this, we've removed the plugin from the store."],
        )

    def test_warning_is_not_a_removal(self):
        body = "After October 30th, if it still does not pass, it will no longer be listed in the directory."
        self.assertEqual(notes.note_from(issue(body), IDS)["kind"], "warned")

    def test_other_issues_are_ignored(self):
        for body in (
            None,
            "The button was removed from the toolbar.",
            "It works again after I have removed the plugin and installed it once more.",
            "Please change your logo, or the plugin may be removed.",
        ):
            self.assertIsNone(notes.note_from(issue(body), IDS))

    def test_unknown_repositories_are_ignored(self):
        self.assertIsNone(notes.note_from(issue("We've removed the plugin from the store."), {}))

    def test_existing_quotes_are_kept(self):
        kept = {**notes.note_from(issue("We've removed the plugin from the store."), IDS), "quotes": ["By hand"]}
        again = notes.note_from(issue("We've removed the plugin from the store."), IDS)
        merged, added = notes.merge([kept], [again])
        self.assertEqual((merged, added), ([kept], []))

    def test_notes_without_a_date_can_be_sorted(self):
        dated = notes.note_from(issue("We've removed the plugin from the store."), IDS)
        undated = {"plugin": "b", "kind": "retired", "by": "maker", "quotes": ["x"], "url": "u"}
        self.assertEqual(notes.merge([undated], [dated])[0], [dated, undated])


if __name__ == "__main__":
    unittest.main()
