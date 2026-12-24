#!/usr/bin/env python3
"""
GitHub User Repos API Data Collection Script for Observatory
Collects all repositories for plugin contributors.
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
    """Collect GitHub repository data for plugin contributors."""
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
    successful_plugins = 0
    successful_users = 0
    
    for idx, row in tqdm(plugins_df.iterrows(), total=total_plugins, desc="Fetching contributor repos"):
        plugin_id = row['id']
        repo = extract_repo_from_url(row['repo'])
        
        if not repo:
            continue

        # First get contributors for this plugin
        contributors_data = client.request(f"repos/{repo}/contributors")
        if not contributors_data:
            continue

        # Get repos for each contributor
        for contributor in contributors_data:
            username = contributor['login']
            # Get all repos for this user (includes topics, descriptions)
            user_repos = client.request(f"users/{username}/repos")
            if user_repos:
                # Save repos data under the user's directory
                save_api_data(user_repos, "user-repos", f"{plugin_id}/{username}")
                successful_users += 1

        successful_plugins += 1

    print(f"Successfully collected repo data for {successful_users} users across {successful_plugins}/{total_plugins} plugins")

if __name__ == "__main__":
    main()
