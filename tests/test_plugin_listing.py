"""Run with: python -m unittest discover tests"""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / 'src/lib/utils/observatory-data-processing/processing'))

from plugin_listing import describe, is_blocked, owner_fields  # noqa: E402

NOTICE = 'This plugin has not been manually reviewed by Obsidian staff.'


class PluginListingTest(unittest.TestCase):
    def test_the_review_notice_is_left_out(self):
        for listed, expected in [
            (f'{NOTICE} Adds a clock.', 'Adds a clock.'),
            (f'Adds a clock. - {NOTICE}', 'Adds a clock.'),
            (f'Adds a clock {NOTICE}', 'Adds a clock'),
            (NOTICE, ''),
            ('Review notes manually. - Fast', 'Review notes manually. - Fast'),
            (None, ''),
        ]:
            self.assertEqual(describe({'description': listed}), expected)

    def test_the_author_changes_only_when_the_plugin_moves(self):
        listed = {'author': 'ada1', 'repo': 'ada1/clock'}
        self.assertEqual(owner_fields(listed, {}), listed)
        self.assertEqual(owner_fields(listed, {'author': 'Ada', 'repo': 'Ada1/Clock'}), {})
        self.assertEqual(
            owner_fields(listed, {'author': 'Ada', 'repo': 'Ada1/old'}), {'repo': 'Ada1/clock'}
        )
        self.assertEqual(
            owner_fields(listed, {'author': 'Bob', 'repo': 'bob/clock'}),
            {'author': 'ada1', 'repo': 'ada1/clock', 'earlierAuthor': 'Bob'},
        )

    def test_blocked_by_id_or_by_repository(self):
        for plugin_id, repo, expected in [
            ('team-relay-sync', None, True),
            ('new-name', 'Entire-VC/evc-team-relay-next', True),
            ('evc-local-sync', 'entire-vc/evc-local-sync-plugin', False),
            ('system3-relay', 'No-Instructions/Relay', False),
        ]:
            self.assertEqual(is_blocked(plugin_id, repo), expected, plugin_id)


if __name__ == '__main__':
    unittest.main()
