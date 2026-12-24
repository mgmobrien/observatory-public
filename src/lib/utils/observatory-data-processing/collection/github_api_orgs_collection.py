#!/usr/bin/env python3
"""
GitHub Organizations API Data Collection Script for Observatory
Collects detailed organization data for plugin repositories owned by organizations.
"""

import click
from tqdm import tqdm
from github_api_shared import (
    GitHubAPIClient,
    get_active_plugins,
    extract_repo_from_url,
    save_api_data
)

@click.command()
@click.option('--token', envvar=['OBSERVATORY_GITHUB_TOKEN', 'GITHUB_TOKEN'], help='GitHub token')
@click.option('--limit', default=0, help='Limit number of plugins to process (0 = no limit)')
@click.option('--plugins', help='Specific plugin IDs to process (comma-separated)')
@click.option('--delay', default=0.05, help='Delay between API requests in seconds')
def main(token: str, limit: int, plugins: str, delay: float):
    """Collect GitHub organization data for Obsidian plugins."""
    if not token:
        raise click.ClickException("GitHub token required. Set via --token or OBSERVATORY_GITHUB_TOKEN env var")

    # Initialize API client
    client = GitHubAPIClient(token, delay)

    # Get plugins to process
    plugins_df = get_active_plugins()
    if plugins:
        plugin_list = [p.strip() for p in plugins.split(',')]
        plugins_df = plugins_df[plugins_df['id'].isin(plugin_list)]
    if limit > 0:
        plugins_df = plugins_df.head(limit)

    total_plugins = len(plugins_df)
    print(f"Processing {total_plugins} plugins...")

    # Process each plugin
    successful = 0
    for idx, row in tqdm(plugins_df.iterrows(), total=total_plugins, desc="Fetching org data"):
        plugin_id = row['id']
        repo = extract_repo_from_url(row['repo'])
        
        if not repo:
            continue

        # Get repo owner from repo path (owner/repo)
        owner = repo.split('/')[0]
        
        # First check if the owner is an organization
        user_data = client.request(f"users/{owner}")
        if user_data and user_data.get('type') == 'Organization':
            # Fetch detailed organization data
            org_data = client.request(f"orgs/{owner}")
            if org_data:
                save_api_data(org_data, "orgs", plugin_id)
                successful += 1

    print(f"Successfully collected organization data for {successful}/{total_plugins} plugins")

if __name__ == "__main__":
    main()
