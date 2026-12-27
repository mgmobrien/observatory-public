"""Run with: python -m unittest discover tests"""

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / 'src/lib/utils/observatory-data-processing/processing'))

from plugin_listing import BLOCKED  # noqa: E402
from classify_new_plugins import (  # noqa: E402
    MAX_SUBCATEGORIES_PER_PLUGIN,
    apply_placements,
    ask_twice,
    categories_of,
    create_prompt,
    enrich_classifications,
    keep_valid,
    validate_classification,
)
from classify_unlisted_plugins import find_unlisted, read_answer, still_there  # noqa: E402

CATEGORIES_DIR = ROOT / 'src/lib/data/observatory-derived/categories'
CATEGORIES = json.loads((CATEGORIES_DIR / 'categories.json').read_text())['categories']
SUBCATEGORIES = json.loads((CATEGORIES_DIR / 'subcategories.json').read_text())
UNLISTED = json.loads((CATEGORIES_DIR / 'unlisted.json').read_text())
PLACEMENTS = json.loads((CATEGORIES_DIR / 'placements.json').read_text())


class SubcategoryPlacementsTest(unittest.TestCase):
    def test_a_plugin_without_an_answer_is_asked_about_again_and_costs_the_others_nothing(self):
        good = {'subcategories': [SUBCATEGORIES[0]['id']], 'tags': []}
        chunk = {id: {'name': id} for id in ('fine', 'forgotten', 'wrong', 'odd', 'never')}
        replies = [
            {
                'fine': good,
                'wrong': {'subcategories': ['made-up'], 'tags': []},
                'odd': {'subcategories': [{'id': 'x'}], 'tags': []},
                'stranger': good,
            },
            {'forgotten': good, 'wrong': good, 'odd': good},
        ]
        asked = []

        def ask(plugins):
            asked.append(list(plugins))
            reply = json.loads(json.dumps(replies[len(asked) - 1]))
            return keep_valid(reply, plugins, SUBCATEGORIES, {'tags': {}})

        answers = enrich_classifications(chunk, ask_twice(chunk, ask))
        self.assertEqual(asked, [list(chunk), ['forgotten', 'wrong', 'odd', 'never']])
        self.assertEqual(set(answers), {'fine', 'forgotten', 'wrong', 'odd'})
        self.assertEqual(answers['fine']['category'], SUBCATEGORIES[0]['category'])

    def test_the_first_answers_stay_when_asking_again_fails(self):
        def ask(plugins):
            if len(plugins) == 1:
                raise RuntimeError('rate limit')
            return {'fine': {}}

        self.assertEqual(ask_twice({'fine': {}, 'forgotten': {}}, ask), {'fine': {}})

    def test_every_category_has_subcategories_and_ids_are_unique(self):
        self.assertEqual({s['category'] for s in SUBCATEGORIES}, {c['id'] for c in CATEGORIES})
        ids = [s['id'] for s in SUBCATEGORIES]
        self.assertEqual(len(ids), len(set(ids)))
        # Addresses under a category that already lead somewhere else
        self.assertFalse({'all', 'downloads', 'plugins.json'} & set(ids))

    def test_placements_name_real_subcategories_once(self):
        ids = {s['id'] for s in SUBCATEGORIES}
        for plugin_id, chosen in [*PLACEMENTS.items(), *UNLISTED.items()]:
            self.assertLessEqual(set(chosen), ids, plugin_id)
            self.assertEqual(len(chosen), len(set(chosen)), plugin_id)
            self.assertLessEqual(len(chosen), MAX_SUBCATEGORIES_PER_PLUGIN, plugin_id)

    def test_unlisted_plugins_are_found_and_kept_by_repository(self):
        repo = {'name': 'Tool', 'description': None, 'manifest': {'name': 'A tool', 'description': 'Does it'}}
        plugins = find_unlisted({'accounts': {'ada': {'login': 'Ada', 'unlisted': [repo]}, 'bob': {'login': 'Bob'}}})
        self.assertEqual(
            plugins, {'ada/tool': {'name': 'A tool', 'author': 'Ada', 'description': 'Does it', 'repo': 'Ada/Tool'}}
        )
        self.assertEqual(still_there({'ada/tool': ['git'], 'ada/gone': ['git']}, plugins), {'ada/tool': ['git']})

    def test_one_bad_answer_leaves_the_others_sorted(self):
        answer = {
            'a/good': {'subcategories': ['git', 'git', 'made-up']},
            'a/category': {'subcategories': ['vault-organization']},
            'a/unclear': {'subcategories': []},
            'a/broken': 'git',
            'a/not-asked': {'subcategories': ['git']},
        }
        asked = ['a/good', 'a/category', 'a/unclear', 'a/missing', 'a/broken']
        self.assertEqual(read_answer(answer, asked, SUBCATEGORIES), {'a/good': ['git'], 'a/unclear': []})

    def test_blocked_plugins_have_no_placement(self):
        self.assertFalse(set(BLOCKED['plugins']) & set(PLACEMENTS))

    def test_categories_follow_from_subcategories(self):
        self.assertEqual(
            categories_of(['own-server-sync', 'backup-versions', 'live-editing'], SUBCATEGORIES),
            {'category': 'backup-sync', 'alsoIn': ['collaboration-teamwork']},
        )

    def test_a_placement_wins_and_other_plugins_are_left_alone(self):
        classifications = {
            'system3-relay': {'category': 'backup-sync', 'name': 'Relay'},
            'discord-rpc': {'category': 'import-external-services', 'alsoIn': []},
            'not-placed-yet': {'category': 'data-analytics'},
        }
        apply_placements(classifications)
        relay = classifications['system3-relay']
        self.assertEqual(relay['subcategories'], PLACEMENTS['system3-relay'])
        self.assertEqual(relay['category'], 'collaboration-teamwork')
        self.assertEqual(relay['name'], 'Relay')
        # Nothing fits it, so it keeps its category
        self.assertEqual(
            classifications['discord-rpc'],
            {'category': 'import-external-services', 'alsoIn': [], 'subcategories': []},
        )
        self.assertEqual(classifications['not-placed-yet'], {'category': 'data-analytics'})

    def test_model_answers_are_cleaned(self):
        answer = {
            'x': {
                'subcategories': ['tables', 'nonsense', 'tables', 'task-lists', 'folders', 'tabs-workspaces'],
                'tags': [],
            },
        }
        validate_classification(answer, ['x'], SUBCATEGORIES, {'tags': {}})
        self.assertEqual(answer['x']['subcategories'], ['tables', 'task-lists', 'folders'])
        self.assertEqual(answer['x']['category'], 'text-editing')
        self.assertEqual(answer['x']['alsoIn'], ['task-management', 'vault-organization'])
        for wrong in ([], ['nonsense'], None):
            with self.assertRaises(ValueError):
                validate_classification(
                    {'x': {'subcategories': wrong, 'tags': []}}, ['x'], SUBCATEGORIES, {'tags': {}}
                )

    def test_the_prompt_offers_every_subcategory(self):
        prompt = create_prompt({'x': {'name': 'X'}}, SUBCATEGORIES, {'tags': {}})
        for subcategory in SUBCATEGORIES:
            self.assertIn(f'"{subcategory["id"]}":', prompt)


if __name__ == '__main__':
    unittest.main()
