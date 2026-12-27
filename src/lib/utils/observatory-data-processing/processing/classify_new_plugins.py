#!/usr/bin/env python3

import json
import time
import anthropic
import sys
import os
import traceback
import re
import argparse
import subprocess
from pathlib import Path

from download_metrics import latest_download_metrics
from plugin_listing import is_blocked, listing_fields, owner_fields

print("Script starting...")
DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-6"
MODEL_ENV_VAR = "ANTHROPIC_MODEL"
DEFAULT_CHUNK_SIZE = 20
DEFAULT_MAX_CLASSIFICATION_PLUGINS = 0
DEFAULT_MAX_ESTIMATED_COST_USD = 5.00
CLASSIFICATIONS_OUTPUT_FILE = Path('static/observatory/plugin-classifications.json')
CATEGORIES_DIR = Path('src/lib/data/observatory-derived/categories')
# Each subcategory belongs to one category, so a plugin's categories follow from its subcategories
SUBCATEGORIES_FILE = CATEGORIES_DIR / 'subcategories.json'
# Checked subcategories by plugin id, main one first. They win over the model's answer.
# An empty list means that no subcategory fits, and the plugin keeps the category it has.
PLACEMENTS_FILE = CATEGORIES_DIR / 'placements.json'
MAX_SUBCATEGORIES_PER_PLUGIN = 3
SUBCATEGORY_RULES = [
    "subcategories lists one to three subcategory ids. The first is the main one: the job people would install the plugin for.",
    "Add a second or third only when the plugin clearly does that job too. Usually there is one.",
    "Go by what the plugin does, not by words in its name. A plugin that only shows or styles tasks does not manage them.",
    "Subcategories of collaboration-teamwork need two or more people working on the same notes. "
    "Sending someone a copy, or working with an AI assistant, does not count.",
    "Subcategories of backup-sync keep one person's notes the same on several devices, or back them up.",
    "Subcategories of ai-assistance are for plugins whose main point is the AI. A flashcard maker that uses AI belongs with flashcards first.",
    "Always give at least one, the nearest one if none fits well.",
]

MODEL_PRICING_PER_MTOK = {
    "claude-sonnet-4-6": {"input": 3.00, "output": 15.00},
    "claude-sonnet-4-5": {"input": 3.00, "output": 15.00},
    "claude-sonnet-4-20250514": {"input": 3.00, "output": 15.00},
    "claude-3-7-sonnet-20250219": {"input": 3.00, "output": 15.00},
    "claude-haiku-4-5": {"input": 1.00, "output": 5.00},
    "claude-haiku-4-5-20251001": {"input": 1.00, "output": 5.00},
    "claude-3-5-haiku-20241022": {"input": 0.80, "output": 4.00},
    "claude-3-haiku-20240307": {"input": 0.25, "output": 1.25},
}


def env_int(name, default):
    value = os.getenv(name)
    if value is None or value == "":
        return default
    try:
        return int(value)
    except ValueError as exc:
        raise ValueError(f"{name} must be an integer, got {value!r}") from exc


def env_float(name, default):
    value = os.getenv(name)
    if value is None or value == "":
        return default
    try:
        return float(value)
    except ValueError as exc:
        raise ValueError(f"{name} must be a number, got {value!r}") from exc


def env_bool(name, default=False):
    value = os.getenv(name)
    if value is None or value == "":
        return default
    return value.lower() in {"1", "true", "yes", "on"}


def compact_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

def print_plugin_ids(label, plugin_ids, limit=50):
    plugin_ids = list(plugin_ids)
    if not plugin_ids:
        return

    print(f"{label}:")
    for plugin_id in plugin_ids[:limit]:
        print(f"  - {plugin_id}")
    remaining = len(plugin_ids) - limit
    if remaining > 0:
        print(f"  ... {remaining} more")

def get_most_recent_file(directory):
    """Get the most recent file from the specified directory."""
    path = Path(directory)
    files = path.glob('metadata-*.json')
    # Get actual file modification times
    files_with_dates = []
    for f in files:
        try:
            date_str = f.name.split('metadata-')[1].split('.json')[0]  # Gets YYYY-MM-DD
            year, month, day = map(int, date_str.split('-'))
            files_with_dates.append((f, (year, month, day)))
        except Exception as e:
            print(f"Error parsing date from {f.name}: {e}")
            continue

    # Sort by actual date components
    files_with_dates.sort(key=lambda x: x[1], reverse=True)

    if not files_with_dates:
        raise Exception(f"No metadata files found in {directory}")

    latest = str(files_with_dates[0][0])
    print(f"Latest file: {latest}")
    return latest

def read_listings():
    """Return each plugin's first day in Obsidian's list, and its newest entry there."""
    metadata_dir = Path('src/lib/data/observatory-raw/obsidian-plugins-metadata')
    metadata_files = sorted(metadata_dir.glob('metadata-*.json'))

    birthdates = {}
    listings = {}
    for file in metadata_files:
        date = file.name.replace('metadata-', '').replace('.json', '')
        data = json.load(file.open())
        for plugin in data:
            if is_blocked(plugin['id'], plugin.get('repo')):
                continue
            if plugin['id'] not in birthdates:
                birthdates[plugin['id']] = date
            listings[plugin['id']] = plugin

    return birthdates, listings

def load_subcategories():
    """Return the subcategories, each with the id of its category."""
    with open(SUBCATEGORIES_FILE, 'r') as f:
        return json.load(f)

def load_files():
    """Load subcategories and tags files."""
    print("Loading configuration files...")
    subcategories = load_subcategories()
    with open('src/lib/data/observatory-derived/tags/tags.json', 'r') as f:
        tags = json.load(f)
    return subcategories, tags

def subcategory_options(subcategories):
    """Return the subcategories the model can choose from, grouped by category to save words."""
    options = {}
    for subcategory in subcategories:
        options.setdefault(subcategory['category'], {})[subcategory['id']] = (
            f"{subcategory['name']}. {subcategory['description']}"
        )
    return options

def categories_of(subcategory_ids, subcategories):
    """Return the main category and the other categories that a plugin's subcategories lie in."""
    category_by_subcategory = {s['id']: s['category'] for s in subcategories}
    category, *also_in = dict.fromkeys(category_by_subcategory[id] for id in subcategory_ids)
    return {'category': category, 'alsoIn': also_in}

def flat_tag_list(tags):
    """Return the allowed tags as a stable flat list."""
    flat_tags = []
    for category in tags['tags'].values():
        flat_tags.extend(category)
    return sorted(set(flat_tags))

def model_input_plugins(plugins):
    """Strip plugin inputs down to classification-relevant fields."""
    return [
        {
            "id": plugin_id,
            "name": data.get("name"),
            "author": data.get("author"),
            "description": data.get("description"),
            "repo": data.get("repo"),
        }
        for plugin_id, data in plugins.items()
    ]

def create_prompt(plugins, subcategories, tags):
    """Create classification prompt for Claude."""
    return "\n".join([
        "Classify Obsidian plugins.",
        "Return only a valid JSON object keyed by plugin id.",
        'Each value must be exactly {"subcategories":["subcategory-id"],"tags":["tag"]}.',
        "Use only listed subcategory ids and tags. Do not echo plugin metadata.",
        *SUBCATEGORY_RULES,
        f"Subcategories by category:{compact_json(subcategory_options(subcategories))}",
        f"Tags:{compact_json(flat_tag_list(tags))}",
        f"Plugins:{compact_json(model_input_plugins(plugins))}",
    ])

def validate_classification(classification, plugin_ids, subcategories, tags):
    """Validate the structure of a classification response."""
    expected_ids = set(plugin_ids)
    actual_ids = set(classification.keys())
    missing_ids = expected_ids - actual_ids
    unexpected_ids = actual_ids - expected_ids
    if missing_ids:
        raise ValueError(f"Classification missing plugin ids: {sorted(missing_ids)}")
    if unexpected_ids:
        raise ValueError(f"Classification returned unexpected plugin ids: {sorted(unexpected_ids)}")

    allowed_subcategories = {subcategory["id"] for subcategory in subcategories}
    allowed_tags = set(flat_tag_list(tags))

    for plugin_id, data in classification.items():
        answer = data.get('subcategories')
        if not isinstance(answer, list):
            raise ValueError(f"Invalid subcategories for {plugin_id}: {answer}")
        chosen = [id for id in dict.fromkeys(answer) if id in allowed_subcategories]
        if not chosen:
            raise ValueError(f"No valid subcategory for {plugin_id}: {answer}")
        data['subcategories'] = chosen[:MAX_SUBCATEGORIES_PER_PLUGIN]
        data.update(categories_of(data['subcategories'], subcategories))
        if not isinstance(data.get('tags'), list):
            raise ValueError(f"Invalid tags structure for {plugin_id}: tags must be a flat array")
        valid_tags = []
        dropped_tags = []
        for tag in data.get('tags', []):
            if not isinstance(tag, str):
                raise ValueError(f"Invalid tag type in {plugin_id}: {tag}")
            if tag in allowed_tags:
                valid_tags.append(tag)
            else:
                dropped_tags.append(tag)
        if dropped_tags:
            print(f"Dropping invalid tags for {plugin_id}: {dropped_tags}")
        data['tags'] = sorted(set(valid_tags))

def keep_valid(classification, plugin_ids, subcategories, tags):
    """The answers that can be used. One bad or missing answer must not cost the others theirs."""
    valid = {}
    for plugin_id in plugin_ids:
        if not isinstance(classification.get(plugin_id), dict):
            print(f"No answer for {plugin_id}")
            continue
        answer = {plugin_id: classification[plugin_id]}
        try:
            validate_classification(answer, [plugin_id], subcategories, tags)
        except (TypeError, ValueError) as e:
            print(f"Unusable answer for {plugin_id}: {e}")
            continue
        valid.update(answer)
    return valid

def ask_twice(plugins, ask):
    """Asks once more about the plugins that got no usable answer. `ask` returns the usable ones."""
    answers = ask(plugins)
    left = {id: data for id, data in plugins.items() if id not in answers}
    if left and answers:
        print(f"Asking again about {', '.join(left)}")
        try:
            answers.update(ask(left))
        except Exception as e:
            # The first answers are paid for and good. A limit stops the next chunk as well.
            print(f"Asking again failed: {e}")
    return answers

def enrich_classifications(chunk, chunk_classifications):
    """Merge model output with source metadata stored locally."""
    enriched = {}
    for plugin_id, source_data in chunk.items():
        model_data = chunk_classifications.get(plugin_id)
        if not model_data:
            continue
        enriched[plugin_id] = {
            "category": model_data["category"],
            "alsoIn": model_data["alsoIn"],
            "subcategories": model_data["subcategories"],
            "description": source_data.get("description"),
            "name": source_data.get("name"),
            "author": source_data.get("author"),
            "repo": source_data.get("repo"),
            "birthdate": source_data.get("birthdate"),
            "tags": model_data.get("tags", []),
        }
    return enriched


def parse_classification_response(response):
    """Extract and parse JSON classification payload from Anthropic response."""
    text_blocks = []
    for block in response.content:
        if getattr(block, 'type', None) == 'text':
            text = getattr(block, 'text', '')
            if text:
                text_blocks.append(text)

    response_text = "\n".join(text_blocks).strip()
    if not response_text:
        raise ValueError("Claude returned empty text content")

    # Handle fenced markdown responses (```json ... ```)
    fenced_match = re.search(r"```(?:json)?\s*(.*?)\s*```", response_text, flags=re.DOTALL | re.IGNORECASE)
    if fenced_match:
        response_text = fenced_match.group(1).strip()

    # Handle prose-wrapped JSON by slicing first/last object braces
    start = response_text.find('{')
    end = response_text.rfind('}')
    if start != -1 and end != -1 and end > start:
        response_text = response_text[start:end + 1]

    return json.loads(response_text)

def apply_placements(classifications):
    """Give the plugins with a checked placement their subcategories and the categories of those."""
    with open(PLACEMENTS_FILE, 'r') as f:
        placements = json.load(f)
    subcategories = load_subcategories()
    for plugin_id, chosen in placements.items():
        if plugin_id in classifications:
            classifications[plugin_id]['subcategories'] = chosen
            if chosen:
                classifications[plugin_id].update(categories_of(chosen, subcategories))

def save_classifications(classifications):
    """Save updated classifications to file."""
    try:
        with open(CLASSIFICATIONS_OUTPUT_FILE, 'r') as f:
            existing = json.load(f)
    except FileNotFoundError:
        print("Creating new classifications file")
        existing = {}
        CLASSIFICATIONS_OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

    # Properly merge new data with existing classifications.
    for plugin_id, new_data in classifications.items():
        existing_data = existing.get(plugin_id, {})
        if existing_data.get('category') and not new_data.get('category'):
            # Keep existing classification data and only update metrics
            metrics_update = {
                'totalDownloads': new_data.get('totalDownloads'),
                'dailyDownloads': new_data.get('dailyDownloads')
            }
            existing[plugin_id].update(metrics_update)
        else:
            # New classification data should preserve metric-only data written earlier.
            existing[plugin_id] = {**existing_data, **new_data}

    # A plugin can be blocked after it was classified
    existing = {
        plugin_id: data for plugin_id, data in existing.items()
        if not is_blocked(plugin_id, data.get('repo'))
    }
    apply_placements(existing)

    # Save back to file
    with open(CLASSIFICATIONS_OUTPUT_FILE, 'w') as f:
        json.dump(existing, f, indent=2, sort_keys=True)
    print(f"Updated metrics for {len(classifications)} plugins")

def commit_classification_progress(enabled, chunk_num, total_chunks, processed_count, total_plugins):
    """Commit and push the classification file after a successful chunk."""
    if not enabled:
        return

    classification_file = str(CLASSIFICATIONS_OUTPUT_FILE)
    subprocess.run(["git", "add", classification_file], check=True)
    diff = subprocess.run(["git", "diff", "--cached", "--quiet", "--", classification_file])
    if diff.returncode == 0:
        print("No classification changes to commit for this chunk")
        return
    if diff.returncode != 1:
        diff.check_returncode()

    message = (
        f"chore: classify plugins chunk {chunk_num} of {total_chunks} "
        f"({processed_count}/{total_plugins})"
    )
    subprocess.run(["git", "commit", "-m", message], check=True)
    subprocess.run(["git", "push"], check=True)
    print(f"Committed and pushed classification progress for chunk {chunk_num}/{total_chunks}")

def get_plugins_to_classify(reclassify_all=False, specific_plugins=None, update_metrics_only=False):
    """Get plugins that need classification.

    Args:
        reclassify_all (bool): If True, returns all plugins regardless of existing classifications
        specific_plugins (list): Optional list of specific plugin IDs to process
        update_metrics_only (bool): If True, returns every known plugin with its newest name,
            repository and description, and refreshed metrics for the current ones
    """
    print("Starting plugins check...")
    try:
        # Load most recent plugins file
        latest_plugins_file = get_most_recent_file('src/lib/data/observatory-raw/obsidian-plugins-metadata')
        print(f"Loading latest plugins from: {latest_plugins_file}")
        with open(latest_plugins_file) as f:
            current_plugins = [
                plugin for plugin in json.load(f)
                if not is_blocked(plugin['id'], plugin.get('repo'))
            ]
        print(f"Loaded {len(current_plugins)} current plugins")

        # Load existing classifications for merging
        try:
            with open('static/observatory/plugin-classifications.json') as f:
                existing_classifications = json.load(f)
        except FileNotFoundError:
            existing_classifications = {}

        birthdates, listings = read_listings()
        print(f"Found birthdates for {len(birthdates)} plugins")

        # List download data files, oldest first
        downloads_dir = Path('src/lib/data/observatory-raw/obsidian-plugins-downloads')
        download_files = sorted(downloads_dir.glob('downloads-*.json'))

        if update_metrics_only:
            metrics = latest_download_metrics(
                download_files, [plugin['id'] for plugin in current_plugins]
            )
            plugins_to_update = {
                plugin_id: {
                    **existing_classifications.get(plugin_id, {}),
                    **owner_fields(plugin, existing_classifications.get(plugin_id, {})),
                    **listing_fields(plugin),
                    **metrics.get(plugin_id, {})
                }
                for plugin_id, plugin in listings.items()
            }
            print(f"Updating metrics for {len(plugins_to_update)} plugins")
            return plugins_to_update

        if specific_plugins:
            # Process only specified plugins
            plugins_to_classify = {
                plugin['id']: {
                    'id': plugin['id'],
                    **listing_fields(plugin),
                    **owner_fields(plugin, {}),
                    'birthdate': birthdates.get(plugin['id'])
                }
                for plugin in current_plugins
                if plugin['id'] in specific_plugins
            }
            print(f"Processing {len(plugins_to_classify)} specified plugins")
            return plugins_to_classify

        if not reclassify_all:
            # Find only unclassified plugins
            plugins_to_classify = {
                plugin['id']: {
                    'id': plugin['id'],
                    **listing_fields(plugin),
                    **owner_fields(plugin, {}),
                    'birthdate': birthdates.get(plugin['id'])
                }
                for plugin in current_plugins
                if (
                    plugin['id'] not in existing_classifications
                    or not existing_classifications[plugin['id']].get('category')
                    or 'subcategories' not in existing_classifications[plugin['id']]
                )
            }
            if plugins_to_classify:
                print_plugin_ids("Unclassified plugins", plugins_to_classify)
            print(f"Found {len(plugins_to_classify)} unclassified plugins")
            return plugins_to_classify
        else:
            # Reclassify all plugins
            plugins_to_classify = {
                plugin['id']: {
                    'id': plugin['id'],
                    **listing_fields(plugin),
                    **owner_fields(plugin, {}),
                    'birthdate': birthdates.get(plugin['id'])
                }
                for plugin in current_plugins
            }
            print(f"Reclassifying {len(plugins_to_classify)} plugins")
            return plugins_to_classify

    except Exception as e:
        print(f"Error in get_plugins_to_classify: {e}")
        print(f"Exception type: {type(e)}")
        print("Stack trace:")
        traceback.print_exc()
        raise e

def output_token_limit(plugin_count):
    return min(2400, max(800, 300 + plugin_count * 90))

def estimate_tokens(text):
    return max(1, (len(text) + 3) // 4)

def estimate_cost_usd(chunks, subcategories, tags, model_name):
    pricing = MODEL_PRICING_PER_MTOK.get(model_name)
    if not pricing:
        print(f"No pricing estimate configured for {model_name}; skipping cost estimate")
        return None

    input_tokens = 0
    output_tokens = 0
    for chunk in chunks:
        prompt = create_prompt(chunk, subcategories, tags)
        input_tokens += estimate_tokens(prompt)
        output_tokens += output_token_limit(len(chunk))

    return (
        (input_tokens / 1_000_000) * pricing["input"]
        + (output_tokens / 1_000_000) * pricing["output"]
    )

def is_usage_limit_error(error):
    message = str(error).lower()
    return (
        "usage limits" in message
        or "credit balance" in message
        or "rate limit" in message
        or "rate_limit" in message
    )

def enforce_plugin_count_limit(total_plugins, max_plugins):
    if max_plugins is None or max_plugins <= 0:
        return
    if total_plugins > max_plugins:
        raise RuntimeError(
            f"Refusing to classify {total_plugins} plugins because MAX_CLASSIFICATION_PLUGINS is "
            f"{max_plugins}. Increase MAX_CLASSIFICATION_PLUGINS or pass --max-plugins for an "
            "intentional manual backfill."
        )

def classify_new_plugins(
    reclassify_all=False,
    specific_plugins=None,
    chunk_size=DEFAULT_CHUNK_SIZE,
    max_plugins=DEFAULT_MAX_CLASSIFICATION_PLUGINS,
    max_estimated_cost_usd=DEFAULT_MAX_ESTIMATED_COST_USD,
    commit_each_chunk=False,
):
    plugins_to_classify = get_plugins_to_classify(reclassify_all=reclassify_all, specific_plugins=specific_plugins)
    if not plugins_to_classify:
        print("No plugins to classify")
        return

    total_plugins = len(plugins_to_classify)
    print(f"Found {total_plugins} plugins to process")
    enforce_plugin_count_limit(total_plugins, max_plugins)

    model_name = os.getenv(MODEL_ENV_VAR, DEFAULT_ANTHROPIC_MODEL)
    print(f"Using Anthropic model: {model_name}")

    subcategories, tags = load_files()

    # Convert dictionary to list for chunking
    plugins_list = list(plugins_to_classify.items())
    chunks = [
        dict(plugins_list[i:i + chunk_size])
        for i in range(0, len(plugins_list), chunk_size)
    ]
    estimated_cost = estimate_cost_usd(chunks, subcategories, tags, model_name)
    if estimated_cost is not None:
        print(f"Estimated maximum classification cost: ${estimated_cost:.4f}")
        if max_estimated_cost_usd and estimated_cost > max_estimated_cost_usd:
            raise RuntimeError(
                f"Refusing estimated ${estimated_cost:.4f} classification job because "
                f"MAX_ANTHROPIC_CLASSIFICATION_COST_USD is ${max_estimated_cost_usd:.4f}. "
                "Raise the limit only for an intentional manual backfill."
            )

    # Initialize Claude client after local guards pass.
    api_key = os.getenv('ANTHROPIC_API_KEY')
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY environment variable not set")
    client = anthropic.Anthropic(api_key=api_key)

    # Process in chunks
    all_classifications = {}
    for index, chunk in enumerate(chunks):
        chunk_num = index + 1
        total_chunks = len(chunks)

        print(f"\nProcessing chunk {chunk_num}/{total_chunks} ({len(chunk)} plugins)")
        print(f"Plugins in this chunk: {', '.join(chunk.keys())}")

        def ask(plugins):
            print("Sending to Claude for classification...")
            response = client.messages.create(
                model=model_name,
                max_tokens=output_token_limit(len(plugins)),
                messages=[{
                    "role": "user",
                    "content": create_prompt(plugins, subcategories, tags)
                }]
            )

            print("Parsing Claude's response...")
            return keep_valid(parse_classification_response(response), plugins, subcategories, tags)

        try:
            chunk_classifications = ask_twice(chunk, ask)
            chunk_classifications = enrich_classifications(chunk, chunk_classifications)
            print(f"Successfully classified {len(chunk_classifications)} plugins in this chunk")

            # Update all_classifications with this chunk's results
            all_classifications.update(chunk_classifications)

            # Save progress after each chunk
            save_classifications(all_classifications)
            commit_classification_progress(
                commit_each_chunk,
                chunk_num,
                total_chunks,
                len(all_classifications),
                total_plugins,
            )
            print(f"Progress: {len(all_classifications)}/{total_plugins} plugins classified")

            # Small delay between chunks to avoid rate limits
            if chunk_num < total_chunks:
                print("Waiting 2 seconds before next chunk...")
                time.sleep(2)

        except Exception as e:
            print(f"Error processing chunk {chunk_num}: {e}")
            print(f"Exception type: {type(e)}")
            print("Stack trace:")
            traceback.print_exc()
            if is_usage_limit_error(e):
                raise RuntimeError("Stopping classification after Anthropic usage/rate-limit error") from e
            print("Continuing with next chunk...")
            continue

    processed_count = len(all_classifications)
    print(f"\nClassification complete! Processed {processed_count}/{total_plugins} plugins")
    if processed_count < total_plugins:
        raise RuntimeError(
            f"Classification incomplete: processed {processed_count}/{total_plugins} plugins"
        )

def parse_args():
    parser = argparse.ArgumentParser(description="Classify Observatory plugins and refresh metrics.")
    parser.add_argument("--reclassify-all", action="store_true")
    parser.add_argument("--update-metrics", action="store_true")
    parser.add_argument("--plugins", default="")
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=env_int("ANTHROPIC_CHUNK_SIZE", DEFAULT_CHUNK_SIZE),
    )
    parser.add_argument(
        "--max-plugins",
        type=int,
        default=env_int("MAX_CLASSIFICATION_PLUGINS", DEFAULT_MAX_CLASSIFICATION_PLUGINS),
        help="Maximum plugins to classify in one run. Defaults to 0, which disables the count limit.",
    )
    parser.add_argument(
        "--max-estimated-cost",
        type=float,
        default=env_float(
            "MAX_ANTHROPIC_CLASSIFICATION_COST_USD",
            DEFAULT_MAX_ESTIMATED_COST_USD,
        ),
        help="Estimated cost ceiling in USD. Use 0 for no cost limit.",
    )
    parser.add_argument(
        "--commit-each-chunk",
        action="store_true",
        default=env_bool("CLASSIFICATION_COMMIT_EACH_CHUNK"),
        help="Commit and push plugin-classifications.json after each successful chunk.",
    )
    return parser.parse_args()

if __name__ == "__main__":
    print("=== Starting classification process ===")
    try:
        args = parse_args()
        specific_plugins = [plugin.strip() for plugin in args.plugins.split(",") if plugin.strip()]
        if specific_plugins:
            print(f"Processing specific plugins: {specific_plugins}")

        if args.update_metrics:
            # Get all existing plugins with new metrics
            plugins_with_metrics = get_plugins_to_classify(
                reclassify_all=True,
                update_metrics_only=True,
            )
            # Just update the metrics in the existing classifications
            save_classifications(plugins_with_metrics)
            print("=== Metrics update complete ===")
            sys.exit(0)

        classify_new_plugins(
            reclassify_all=args.reclassify_all,
            specific_plugins=specific_plugins or None,
            chunk_size=args.chunk_size,
            max_plugins=args.max_plugins,
            max_estimated_cost_usd=args.max_estimated_cost,
            commit_each_chunk=args.commit_each_chunk,
        )
        print("=== Classification process complete ===")
    except Exception as e:
        print(f"Error in main process: {e}")
        print(f"Exception type: {type(e)}")
        print("Stack trace:")
        traceback.print_exc()
        sys.exit(1)
