#!/usr/bin/env python3
"""Sorts the plugins outside Obsidian's store into the same subcategories as those in it.

Reads static/observatory/makers.json, so it runs after process-makers.ts. A plugin is sorted once.
To move one, change its line in the output file. It is then left alone.
"""

import json
import os
from pathlib import Path

import anthropic

from classify_new_plugins import (
    CATEGORIES_DIR,
    DEFAULT_ANTHROPIC_MODEL,
    DEFAULT_CHUNK_SIZE,
    DEFAULT_MAX_ESTIMATED_COST_USD,
    MODEL_ENV_VAR,
    create_prompt,
    estimate_cost_usd,
    is_usage_limit_error,
    load_files,
    output_token_limit,
    parse_classification_response,
    validate_classification,
)

MAKERS_FILE = Path('static/observatory/makers.json')
# Subcategory ids by "owner/repository" in lowercase, main one first
OUTPUT_FILE = CATEGORIES_DIR / 'unlisted.json'
# A night with more leaves the rest for the next one
MAX_PER_NIGHT = 600


def find_unlisted(makers):
    """What the model reads about each unlisted plugin, by "owner/repository" in lowercase."""
    return {
        f"{account['login']}/{repo['name']}".lower(): {
            'name': repo['manifest']['name'],
            'author': account['login'],
            # Many makers leave the sample plugin's text in one of the two
            'description': ' / '.join(filter(None, [repo['manifest']['description'], repo.get('description')])),
            'repo': f"{account['login']}/{repo['name']}",
        }
        for account in makers['accounts'].values()
        for repo in account.get('unlisted') or []
    }


def still_there(placements, plugins):
    """Without those that joined the list, went away, or whose maker asked to be removed."""
    return {repo: chosen for repo, chosen in placements.items() if repo in plugins}


def save(placements):
    lines = (f'{json.dumps(repo)}: {json.dumps(chosen)}' for repo, chosen in sorted(placements.items()))
    OUTPUT_FILE.write_text('{\n' + ',\n'.join(lines) + '\n}\n')


def main():
    plugins = find_unlisted(json.loads(MAKERS_FILE.read_text()))
    if not plugins:
        raise RuntimeError(f'No unlisted plugins in {MAKERS_FILE}')
    placements = still_there(json.loads(OUTPUT_FILE.read_text()), plugins)
    save(placements)

    new = [(repo, plugin) for repo, plugin in plugins.items() if repo not in placements][:MAX_PER_NIGHT]
    print(f'{len(plugins)} unlisted plugins, {len(new)} to sort')
    if not new:
        return

    model = os.getenv(MODEL_ENV_VAR) or DEFAULT_ANTHROPIC_MODEL
    subcategories, tags = load_files()
    chunks = [dict(new[i:i + DEFAULT_CHUNK_SIZE]) for i in range(0, len(new), DEFAULT_CHUNK_SIZE)]
    cost = estimate_cost_usd(chunks, subcategories, tags, model)
    if cost is not None and cost > DEFAULT_MAX_ESTIMATED_COST_USD:
        raise RuntimeError(f'Refusing a job of about ${cost:.2f}')

    client = anthropic.Anthropic()
    failed = 0
    for chunk in chunks:
        try:
            response = client.messages.create(
                model=model,
                max_tokens=output_token_limit(len(chunk)),
                messages=[{'role': 'user', 'content': create_prompt(chunk, subcategories, tags)}],
            )
            answer = parse_classification_response(response)
            validate_classification(answer, chunk.keys(), subcategories, tags)
        except Exception as error:
            if is_usage_limit_error(error):
                raise
            print(f'::warning::{len(chunk)} unlisted plugins not sorted, tried again next night: {error}')
            failed += len(chunk)
            continue
        placements.update({repo: answer[repo]['subcategories'] for repo in chunk})
        save(placements)
    print(f'Sorted {len(new) - failed} of {len(new)}')


if __name__ == '__main__':
    main()
