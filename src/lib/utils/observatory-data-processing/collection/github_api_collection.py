#!/usr/bin/env python3
"""
GitHub API Data Collection Script for Observatory
Collects release data for Obsidian plugins and saves as daily snapshots.
"""

import os
import json
import time
import datetime
import requests
import pandas as pd
import click
from pathlib import Path
from tqdm import tqdm

# Configuration
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
DATA_DIR = BASE_DIR / "data" / "observatory-raw" / "github-api-releases"
METADATA_PATH = BASE_DIR / "data" / "observatory-standardized" / "obsidian_stats_metadata_processed.parquet"

# GitHub API settings
API_BASE = "https://api.github.com"

def extract_repo_from_url(repo_url):
    """Extract owner/repo from full GitHub URL."""
    if not repo_url or not isinstance(repo_url, str):
        return None
    return repo_url.replace("https://github.com/", "").strip("/")

def fetch_releases(repo, headers):
    """Fetch releases data for a repository."""
    if not repo:
        return None

    url = f"{API_BASE}/repos/{repo}/releases"
    try:
        response = requests.get(url, headers=headers)

        # Check for rate limiting
        if response.status_code == 403 and "rate limit" in response.text.lower():
            remaining = int(response.headers.get("X-RateLimit-Remaining", 0))
            print(f"Rate limit issue: {remaining} requests remaining")
            if remaining <= 10:
                reset_time = int(response.headers.get("X-RateLimit-Reset", 0))
                wait_seconds = reset_time - int(time.time()) + 10
                print(f"Rate limit almost exhausted. Waiting {wait_seconds} seconds...")
                time.sleep(wait_seconds)
                return fetch_releases(repo, headers)  # Retry after waiting

        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        print(f"Error fetching releases for {repo}: {e}")
        return None

@click.command()
@click.option('--token', envvar=['OBSERVATORY_GITHUB_TOKEN', 'GITHUB_TOKEN'], help='GitHub token')
@click.option('--limit', default=0, help='Limit number of plugins to process (0 = no limit)')
@click.option('--plugins', help='Specific plugin IDs to process (comma-separated)')
@click.option('--delay', default=0.05, help='Delay between API requests in seconds')
def main(token, limit, plugins, delay):
    """Collect GitHub releases data for Obsidian plugins."""
    if not token:
        raise click.ClickException("GitHub token required. Set via --token or OBSERVATORY_GITHUB_TOKEN env var")

    headers = {
        "Accept": "application/vnd.github.v3+json",
        "Authorization": f"token {token}"
    }

    timestamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d_%H%M%SZ")
    print(f"Starting GitHub API data collection for {timestamp}")

    # Create data directory if it doesn't exist
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # Load metadata to get repository URLs
    try:
        # First try to load from parquet if it exists
        if os.path.exists(METADATA_PATH):
            df_metadata = pd.read_parquet(METADATA_PATH)
        else:
            # Fallback to the latest metadata JSON file
            print("Parquet file not found, falling back to JSON metadata")
            metadata_dir = BASE_DIR / "data" / "observatory-raw" / "obsidian-plugins-metadata"
            if not metadata_dir.exists():
                raise Exception(f"Metadata directory not found: {metadata_dir}")

            metadata_files = sorted([f for f in os.listdir(metadata_dir) if f.endswith('.json')])
            if not metadata_files:
                raise Exception("No metadata files found")

            latest_file = metadata_dir / metadata_files[-1]
            print(f"Using latest metadata file: {latest_file}")

            # Load JSON file
            with open(latest_file, 'r') as f:
                metadata_list = json.load(f)

            # Convert list of objects to DataFrame
            df_metadata = pd.DataFrame(metadata_list)

            # Create 'status' column (all active since these are from current metadata)
            df_metadata['status'] = 'active'

        # Filter to active plugins with valid repos
        active_plugins = df_metadata[df_metadata['status'] == 'active']
        plugins_with_repos = active_plugins[active_plugins['repo'].notna()]

        # Apply plugin-specific filters if provided
        if plugins:
            plugin_list = [p.strip() for p in plugins.split(',')]
            plugins_with_repos = plugins_with_repos[plugins_with_repos['id'].isin(plugin_list)]
            print(f"Filtering to {len(plugin_list)} specified plugins")

        # Apply limit if provided
        if limit > 0:
            plugins_with_repos = plugins_with_repos.head(limit)
            print(f"Limiting to {limit} plugins")

        total_plugins = len(plugins_with_repos)
        print(f"Found {total_plugins} active plugins with GitHub repositories to process")

        # Process each plugin
        successful = 0
        for idx, row in tqdm(plugins_with_repos.iterrows(), total=total_plugins, desc="Fetching releases"):
            plugin_id = row['id']
            repo_url = row['repo']
            repo = extract_repo_from_url(repo_url)

            if not repo:
                continue

            # Create plugin directory if needed
            plugin_dir = DATA_DIR / plugin_id
            plugin_dir.mkdir(exist_ok=True)

            # Fetch and save release data
            releases = fetch_releases(repo, headers)
            if releases is not None:
                output_file = plugin_dir / f"releases_{timestamp}.json"
                with open(output_file, 'w') as f:
                    json.dump(releases, f, indent=2)
                successful += 1

            # Add delay between requests
            if delay > 0:
                time.sleep(delay)

        print(f"Successfully collected data for {successful}/{total_plugins} plugins")

    except Exception as e:
        print(f"Error in data collection process: {e}")
        raise

if __name__ == "__main__":
    main()
